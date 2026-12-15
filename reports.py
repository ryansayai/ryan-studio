"""Read-only CSV and Excel ingestion, works with local platform exports."""
import csv, io, datetime as dt, zipfile, re, math, uuid
from openpyxl import load_workbook, Workbook
from openpyxl.utils.datetime import from_excel

PLAT = ['抖音', '视频号', '小红书', 'B站']
ALIAS = {
    'platform': '平台|渠道|发布平台|所属平台',
    'title': '标题|作品描述|视频标题|作品标题|稿件标题|笔记标题|作品名称|作品|笔记名称|内容标题|视频描述|描述|视频名称|稿件名称|笔记',
    'date': '发布日|发布时间|发表时间|投稿时间|发布日期|作品发布时间|日期|笔记发布时间|发表日期|视频发布时间',
    'plays': '播放量|播放数|播放|播放次数|观看|阅读量|观看量|观看数|浏览量|浏览数|播放人数|观看次数|视频播放量|观看人数|阅读数|views',
    'fans': '涨粉|涨粉量|粉丝增量|净增粉丝|新增粉丝|涨粉数|粉丝增长|新增关注|关注量|关注数|吸粉量|新增粉丝数|新增关注数|粉丝增量数',
    'likes': '点赞|点赞量|点赞数|获赞|获赞数|喜欢|喜欢数|赞',
    'shares': '转发量|分享|分享数|分享量|转发|转发数|分享次数',
    'comments': '评论数|评论|评论量|评论次数',
    'favs': '收藏量|收藏|收藏数|收藏次数|收藏人数|saves',
    'j2': '2秒跳出率|2s跳出率|2秒跳出|2s跳出',
    'w5': '5秒完播率|5s完播率|5秒完播|5s完播',
    'completion': '完播率|整体完播率',
    'category': '分类|内容类型|作品类型|体裁|笔记类型',
    'topic': '选题编号|选题ID|关联选题',
    'data_asof': '数据截至|统计日期|更新日期|数据日期|数据截止日期|快照时间',
    'url': '链接|视频链接|笔记链接|作品链接',
    'pid': '作品id|笔记id|稿件id|视频id|bvid|平台作品id',
    'ctr': '封面点击率|点击率',
    'avg_secs': '平均播放时长|平均观看时长',
}
fields = [
    'platform', 'title', 'date', 'plays', 'likes', 'comments', 'favs', 'shares',
    'fans', 'w5', 'j2', 'completion', 'topic', 'data_asof', 'category', 'url',
    'pid', 'ctr', 'avg_secs'
]
nums = {'plays', 'likes', 'comments', 'shares', 'favs', 'fans', 'j2', 'w5', 'completion', 'ctr', 'avg_secs'}


def norm(v):
    return re.sub(r'\s|[（(].*?[)）]|[%％]', '', str(v or '')).lower()


headers = {norm(x): k for k, v in ALIAS.items() for x in [k] + v.split('|')}


def datestr(x):
    if isinstance(x, (float, int)):
        x = from_excel(x)
    if isinstance(x, dt.date):
        return x.strftime('%Y-%m-%d')
    s = str(x or '').strip().replace('年', '-').replace('月', '-').replace('日', '')
    for fmt in ('%Y-%m-%d', '%Y/%m/%d', '%Y.%m.%d', '%Y%m%d'):
        try:
            return dt.datetime.strptime(s.split(' ')[0].split('T')[0], fmt).date().isoformat()
        except ValueError:
            pass
    raise ValueError('无法识别日期 ' + s[:24])


def numeric(v, k):
    x = str(v).replace(',', '').replace('，', '').replace('％', '%').strip()
    n = float(x.rstrip('万亿%秒s')) * (1e4 if x.endswith('万') else 1e8 if x.endswith('亿') else 1)
    if not math.isfinite(n) or (n < 0 and k != 'fans'):
        raise ValueError('数值范围错误')
    if k in ('w5', 'j2', 'completion', 'ctr'):
        if '%' in x or n > 1:
            n /= 100
        if n > 1:
            raise ValueError('百分比超出范围')
    return round(n, 7)


def rows_for(name, b):
    if len(b) > 16000000:
        raise ValueError('文件超过 16 MB')
    if name.lower().endswith('.xlsx'):
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            if sum(i.file_size for i in z.infolist()) > 96000000:
                raise ValueError('Excel 文件过大')
        wb = load_workbook(io.BytesIO(b), read_only=True, data_only=True, keep_links=False)
        try:
            for sh in wb.worksheets[:12]:
                yield sh.iter_rows(
                    values_only=True,
                    max_col=min(160, sh.max_column or 160),
                    max_row=min(20040, sh.max_row or 20040),
                )
        finally:
            wb.close()
    elif name.lower().endswith('.csv'):
        try:
            s = b.decode('utf-8-sig')
        except UnicodeDecodeError:
            s = b.decode('gb18030')
        yield csv.reader(io.StringIO(s), delimiter='\t' if s[:2000].count('\t') > s[:2000].count(',') else ',')
    else:
        raise ValueError('请使用 CSV 或 XLSX 文件')


def read_report(name, b, platform='', stamp=''):
    stamp = stamp or dt.date.today().isoformat()
    for sheet in rows_for(name, b):
        cols = []
        result = []
        issues = []
        for idx, row in enumerate(sheet, 1):
            if not cols:
                probe = [headers.get(norm(x)) for x in row]
                if {'title', 'date', 'plays'} <= set(probe):
                    cols = probe
                if idx >= 40 and not cols:
                    break
                continue
            if not any(x is not None and str(x).strip() for x in row):
                continue
            raw = {
                k: v for k, v in zip(cols, row)
                if k and v is not None and str(v).strip() not in ('', '--', '-', '—', 'N/A', '/')
            }
            if raw.get('title') in ('总计', '合计', '汇总'):
                continue
            try:
                pf = str(raw.get('platform') or platform).strip()
                pf = {'微信视频号': '视频号', '哔哩哔哩': 'B站', 'bilibili': 'B站', 'b站': 'B站'}.get(pf, pf)
                if pf not in PLAT:
                    raise ValueError('请选择平台或填写平台列')
                if not raw.get('title') or 'plays' not in raw:
                    raise ValueError('需要标题和播放量')
                rec = {k: (numeric(v, k) if k in nums else str(v).strip()) for k, v in raw.items()}
                rec.update(
                    title=str(raw['title']).strip(),
                    date=datestr(raw.get('date')),
                    platform=pf,
                    data_asof=datestr(raw.get('data_asof', stamp)),
                    source=name,
                )
                if rec['date'] > rec['data_asof']:
                    raise ValueError('发布日期晚于数据日期')
                result.append(rec)
            except (TypeError, ValueError, OverflowError) as e:
                issues.append(f'第 {idx} 行 · {str(e)[:70]}')
        if cols:
            if issues:
                raise ValueError('，'.join(issues[:3]) + f'（共 {len(issues)} 行，整表未写入）')
            if not result:
                raise ValueError('表中没有作品')
            if len(result) > 20000:
                raise ValueError('请将作品表拆分为每份不超过两万条')
            return result
    raise ValueError('未识别到标题、发布时间、播放量这三列。请对照模板。')


def merge(state, rows):
    posts = state['posts']
    ids = {(p['platform'], p['pid']): p for p in posts if p.get('pid')}
    key = lambda p: (p['platform'], p['date'], re.sub(r'\s', '', p['title']).casefold())
    bykey = {key(p): p for p in posts}
    for p in posts:
        if p.get('ccTitle'):
            bykey.setdefault(key(dict(p, title=p['ccTitle'])), p)
    topics = {t['id']: t for t in state['topics']}
    added = changed = ignored = 0
    for r in rows:
        p = ids.get((r['platform'], r.get('pid'))) or bykey.get(key(r))
        if p and p.get('pid') and r.get('pid') and p['pid'] != r['pid']:
            p = None
        if r.get('topic') and r['topic'] not in topics:
            raise ValueError('选题编号不存在 ' + r['topic'])
        if p and p['data_asof'] > r['data_asof']:
            ignored += 1
            continue
        if p:
            if all(p.get(k) == v for k, v in r.items() if k != 'source'):
                ignored += 1
                continue
            p.setdefault('history', []).append({k: p[k] for k in [*nums, 'data_asof', 'source'] if k in p})
            bykey.pop(key(p), None)
            p.update(r)
            changed += 1
        else:
            uid = uuid.uuid4().hex
            p = dict(id=uid, history=[], group=uid, **r)
            posts.append(p)
            added += 1
        if p.get('pid'):
            ids[(p['platform'], p['pid'])] = p
        if p.get('topic'):
            p['group'] = p['topic']
        bykey[key(p)] = p
    return dict(added=added, changed=changed, ignored=ignored)


def excel(data=None):
    wb = Workbook()
    ws = wb.active
    ws.title = '作品数据'
    ws.append(
        [ALIAS[x].split('|')[0] for x in fields]
        + (['数据来源', '涨粉与留存统计日', '涨粉同期播放', '平台原始标题', '看板时间'] if data else [])
    )

    def safe(v):
        return "'" + v if isinstance(v, str) and v.startswith(('=', '+', '-', '@', '\t', '\r')) else v

    if data:
        for p in data['posts']:
            cc = str(p.get('source', '')).startswith('ChatCut')
            hist = p.get('priorMetrics') if cc else None
            prior = hist or p
            available = any(p.get(k) is not None for k in ['fans', 'w5', 'j2', 'completion'])
            extra = [
                p.get('source'),
                prior.get('data_asof') if available else None,
                prior.get('plays') if p.get('fans') is not None else None,
                p.get('ccTitle'),
                p.get('ccStamp') if cc else None,
            ]
            ws.append([safe(p.get(k)) for k in fields] + [safe(v) for v in extra])
        ws = wb.create_sheet('选题')
        keys = ['id', 'title', 'line', 'stage', 'date', 'next', 'file', 'judgment', 'note']
        ws.append(['编号', '选题', '内容线', '阶段', '计划截止', '下一步', '原稿文件名', '判断', '备注'])
        for t in data['topics']:
            ws.append([safe(t.get(k)) for k in keys])
    for sh in wb:
        sh.freeze_panes = 'B2'
        sh.auto_filter.ref = sh.dimensions
        for col in sh.columns:
            sh.column_dimensions[col[0].column_letter].width = 48 if col[0].column == 2 else 18
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
