"""Import only the visible columns of a ChatCut desktop post report."""
from collections import Counter, defaultdict
import datetime as dt
import re, uuid
from reports import nums

HEADERS = '帖子 原帖链接 播放量 互动次数 互动率 点赞 评论 收藏数 转发数 曝光量 封面曝光量'.split()
FIELDS = ['plays', 'interactions', 'engagement', 'likes', 'comments', 'favs', 'shares', 'exposure', 'cover_exposure']


def _account_regex(accounts):
    names = [re.escape(a.strip()) for a in (accounts or []) if isinstance(a, str) and a.strip()]
    if names:
        acct = '(?:' + '|'.join(sorted(names, key=len, reverse=True)) + ')'
        return re.compile(rf'(.+) (抖音|小红书|视频号|微信视频号|B站|哔哩哔哩) ({acct}) (\d{{4}})年(\d{{1,2}})月(\d{{1,2}})日')
    return re.compile(r'(.+) (抖音|小红书|视频号|微信视频号|B站|哔哩哔哩) (.+?) (\d{4})年(\d{1,2})月(\d{1,2})日')


def key(pf, day, title):
    return pf, day, re.sub(r'\s', '', title).casefold()


def number(x, k):
    if x in ('—', '--', '-'):
        return None
    if k == 'engagement':
        if not re.fullmatch(r'\d{1,6}(\.\d{1,4})?%', x):
            raise ValueError('互动率格式不正确')
        return round(float(x[:-1]) / 100, 7)
    if not re.fullmatch(r'(?:\d{1,13}|\d{1,3}(?:,\d{3}){1,4})', x):
        raise ValueError('存在无法识别的数据列，未写入')
    return int(x.replace(',', ''))


def parse(text, accounts=None):
    if not isinstance(text, str) or len(text) > 1600000 or re.search('https?://|xsec_token', text, re.I):
        raise ValueError('请只传入看板的单帖列，移除原帖网址。')
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    if len(lines) < 23 or not lines[0].startswith('更新于 '):
        raise ValueError('需要 ChatCut 单帖明细和看板更新时间。')
    stamp = dt.datetime.strptime(lines.pop(0), '更新于 %Y/%m/%d %H:%M')
    if stamp > dt.datetime.now() + dt.timedelta(minutes=10):
        raise ValueError('看板时间晚于本机时间。')
    expired = set()
    while lines and ('登录已过期' in lines[0] or '需要重新登录' in lines[0]):
        warning = lines.pop(0)
        expired.update(p for p in ('视频号', '抖音', '小红书', 'B站') if p in warning)
    if [x.split(' Description:')[0] for x in lines[:len(HEADERS)]] != HEADERS:
        raise ValueError('表头不匹配，请在 ChatCut 选择「按帖子」，使用默认列。')
    count = re.fullmatch(r'已显示 ([\d,]+) / 共 ([\d,]+) 条', lines[-1])
    if not count:
        raise ValueError('没有找到看板条数，未写入。')
    shown, total = [int(x.replace(',', '')) for x in count.groups()]
    data = lines[len(HEADERS):-1]
    if not shown or shown != total or len(data) != shown * 10:
        raise ValueError('单帖未加载完整，未写入。请在全部频道中滚动到底部加载所有帖子。')
    pattern = _account_regex(accounts)
    results = []
    seen = set()
    for i in range(0, len(data), 10):
        match = pattern.fullmatch(data[i])
        if not match:
            raise ValueError(f'第 {1 + i // 10} 条账号、标题或日期无法匹配，请检查设置中的 ChatCut 账号名。')
        title, pf, _user, y, m, d = match.groups()
        pf = {'微信视频号': '视频号', '哔哩哔哩': 'B站'}.get(pf, pf)
        day = dt.date(int(y), int(m), int(d))
        if day > stamp.date():
            raise ValueError('发布日期晚于看板日期。')
        k = key(pf, day.isoformat(), title)
        if k in seen:
            raise ValueError(f'第 {1 + i // 10} 条与另一条重名且同日发布，需先核对。')
        seen.add(k)
        v = {col: number(x, col) for col, x in zip(FIELDS, data[i + 1:i + 10])}
        if v['plays'] == 0 and any(v[x] for x in ('likes', 'interactions', 'comments', 'shares', 'favs')):
            v['plays'] = None
        results.append(dict(platform=pf, title=title, date=day.isoformat(), metrics=v))
    return stamp.isoformat(timespec='minutes'), sorted(expired), results


def import_snapshot(state, text):
    accounts = (state.get('profile') or {}).get('chatcutAccounts') or []
    stamp, expired, rows = parse(text, accounts=accounts)
    last = state.get('chatcut', {})
    if stamp < last.get('stamp', ''):
        raise ValueError('该看板早于已入库的快照，未写入。')
    counts = dict(Counter(r['platform'] for r in rows))
    posts = state['posts']
    index = {}
    days = defaultdict(set)
    for p in posts:
        for title in {p['title'], p.get('ccTitle', p['title'])}:
            k = key(p['platform'], p['date'], title)
            index[k] = p if k not in index or index[k] is p else None
        days[(p['platform'], p['date'])].add(p['id'])
    matches = []
    used = set()
    for row in rows:
        pf, day, title = row['platform'], row['date'], row['title']
        k = key(pf, day, title)
        p = index.get(k)
        if k in index and (p is None or p['id'] in used):
            raise ValueError('存在多条可能匹配的旧记录，已暂停写入。')
        if p:
            used.add(p['id'])
        matches.append((row, p))
    added = changed = ignored = protected = unknown = 0
    for row, p in matches:
        pf, day, title = row['platform'], row['date'], row['title']
        v = row['metrics']
        cache = pf in expired
        if not p and days[pf, day] - used:
            raise ValueError(f'{pf} {day} 有同日未匹配的旧作品，可能改过标题，需核对。')
        if p and (p['data_asof'] > stamp[:10] or (cache and p.get('source') != 'ChatCut · 缓存')):
            ignored += 1
            continue
        if p and (p.get('plays') or 0) > 0 and (not v['plays'] or v['plays'] < p['plays']):
            ignored += 1
            protected += 1
            continue
        if v['plays'] is None:
            unknown += 1
        fields = {col: x for col, x in v.items() if x is not None}
        source = 'ChatCut · 缓存' if cache else 'ChatCut'
        if p:
            if p.get('ccStamp') == stamp and p.get('source') == source and all(p.get(col) == x for col, x in fields.items()):
                ignored += 1
                continue
            if p.get('source') == source and all(p.get(col) == x for col, x in fields.items()):
                p['ccStamp'] = stamp
                if not cache:
                    p['data_asof'] = stamp[:10]
                ignored += 1
                continue
            if not str(p.get('source', '')).startswith('ChatCut'):
                p['priorMetrics'] = {col: p[col] for col in [*nums, 'data_asof'] if p.get(col) is not None}
            history = p.setdefault('history', [])
            history.append({col: p[col] for col in {*nums, *FIELDS, 'source', 'data_asof', 'ccStamp'} if col in p})
            changed += 1
        else:
            uid = uuid.uuid4().hex
            p = dict(id=uid, group=uid, platform=pf, date=day, title=title, history=[], plays=None)
            posts.append(p)
            added += 1
        p.update(fields, ccTitle=title, ccStamp=stamp, data_asof=stamp[:10], source=source)
    info = dict(stamp=stamp, counts=counts, expired=expired, protected=protected, unknown=unknown, total=len(rows))
    state['chatcut'] = info
    return dict(added=added, changed=changed, ignored=ignored, **info)
