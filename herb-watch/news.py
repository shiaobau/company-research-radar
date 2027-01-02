"""Build a small Traditional Chinese index from the public GDELT Article List.
Metadata © The GDELT Project, https://www.gdeltproject.org/ . Text and images are not mirrored.
"""
import gzip,html,json,re,sys,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from datetime import datetime,timezone,timedelta
from urllib.parse import urlsplit,urlunsplit
from urllib.request import Request,urlopen
from opencc import OpenCC

ROOT=Path(__file__).resolve().parent
OUT=ROOT/'news.json'
TW=timezone(timedelta(hours=8))
CC=OpenCC('s2twp')
SIMP=OpenCC('t2s')
# Common raw-material terms for matching briefs whose titles omit the commodity.
terms="""人参 西洋参 白术 茯苓 山茱萸 山药 枸杞 枸杞子 三七 黄芪 黄耆 当归 党参 川芎 柴胡 白芷 丹参 夏枯草 五味子 红参 金银花 黄连 黄芩 陈皮 熟地黄 生地黄 牡丹皮 白芍 红花 西红花 藏红花 浙贝母 川贝母 贝母 麦冬 麦门冬 太子参 天麻 砂仁 酸枣仁 薏苡仁 杜仲 莲子 麦芽 生姜 干姜 肉桂 玫瑰花 胡椒 花椒 八角茴香 甘草 半夏 白及 白芨 黄精 天冬 延胡索 元胡 菊花 连翘 桔梗 山楂 百合 玄参 桑葚 大枣 红枣 板蓝根 茜草 冬虫夏草 鹿茸 乳香 没药 猪苓 白鲜皮 羌活 牛膝 桑叶 菟丝子 灵芝 石斛 石菖蒲 皂角刺 苍术 干地黄 益母草 厚朴 大黄 乌梅 薄荷 艾叶 枳实 肉苁蓉 何首乌 赤芍 决明子 泽泻 葛根 茯神 重楼 海金沙 远志 吴茱萸 掌叶大黄 款冬花 阿胶 黄柏 藁本 薏仁 血竭 酸枣仁 益智仁 防风 麝香 射干 辛夷 草果 覆盆子 白扁豆 荆芥 高良姜 广藿香 化橘红 附子""".split()
patterns=re.compile('|'.join(sorted(set(terms),key=lambda x:(-len(x),x))))
context=re.compile(r'中药材|中草药|药农|本草|中药饮片|药市|道地药|药用|药食同源|中药原料|药材|[药藥]企|产新|收购价|采收|种植|采挖|中药产业|药膳|炮制')
market=re.compile(r'价格|行情|指数|涨幅|跌幅|上货|走货|批发价|交易量|供需|收购|销售|出口|产销|交易市场|采购')
origin=re.compile(r'产地|产区|新货|产新|田间|种苗|采挖|种植|采收|丰收|增产|减产|丰产|亩产|药农|采摘|收获|基地|春耕|育种')
analysis=re.compile(r'产业|炮制|药材质量|供应链|溯源|栽培|初加工|药用价值|质量问题|品种|农残|产量|药材标准')
reject=re.compile(r'黑幕|曝光|南板蓝根|藤三七|菊花脑|番木瓜|梦百合|黑芝麻智能|三七互娱|六味地黄丸股票|涨停|个股|收盘|持股|限售|证券|智能驾驶|股票|估值|基金净值|莲花控股|金银花露|招聘|抽奖|博彩|彩票|功效与作用|秘方|治疗|偏方|行贿|人参[与加选赛会军政保]|红花岗|大黄鱼|山药蛋派|当归来|白芍药花|此心安处|人生|玫瑰花束|黑神话')
def source(raw):
    try:
        u=urlsplit(raw)
        if u.scheme not in ('http','https') or not u.hostname or u.username or u.password or u.port or len(raw)>450:return
        host=u.hostname.lower()
        if not re.fullmatch(r'[a-z0-9.-]+\.[a-z]{2,}',host):return
        if any(host==x or host.endswith('.'+x) for x in ('zyctd.com','yt1998.com','zyczsw.com','aweb.com.cn','cnfin.com','baijiahao.baidu.com')):return
        if not any(host==x or host.endswith('.'+x) for x in ('gov.cn','org.cn','news.cn','people.com.cn','cctv.com','xinhuanet.com','chinanews.com.cn','chinanews.com','bjd.com.cn','gmw.cn','gansudaily.com.cn','gscn.com.cn','zjol.com.cn','rednet.cn','cnhubei.com','cnr.cn','cqnews.net','hebnews.cn','yunnan.cn','sichuan.scol.com.cn','jfdaily.com','southcn.com','ndrc.gov.cn','xhby.net','china.com.cn','nongmin.com','ce.cn','henan.gov.cn','chinadaily.com.cn','dzwww.com','newssc.org','dahe.cn','enorth.com.cn','cnfol.com','cna.com.tw','gov.tw','gov.hk','cicg.org.cn','66wz.com','cnjiwang.com','xwh.cn','epaper.jl.gov.cn','hubeidaily.net','hnrb.voc.com.cn','huanqiu.com','yicai.com','thepaper.cn','stdaily.com','agri.cn','eastday.com','china.com','paper.cn','xzxw.com','sznews.com','dazhong.com','jschina.com.cn')):return
        if re.search(r'[\s\\]|\b(?:redirect|url|target)=',raw,re.I):return
        return host,urlunsplit(('https',host,u.path,u.query,''))
    except (ValueError,TypeError,AttributeError):return
def clean(s):
    return re.sub(r'\s+',' ',re.sub(r'<[^>]*>','',html.unescape(str(s or '')))[:400]).strip()
def parse(row,now):
    title=clean(row.get('title'))
    if not 5<=len(title)<=110 or not re.search('[一-龥]{2}',title):return
    src=source(row.get('url'))
    if not src:return
    host,link=src
    text=title+' '+clean(row.get('desc'))
    if not (context.search(text) or patterns.search(title) or re.search('藥材|中藥|黃耆|藥農',text)):return
    text=SIMP.convert(text)
    if reject.search(text) or '天地网' in text or '药通网' in text:return
    if not (context.search(text) or (patterns.search(title) and market.search(title))):return
    kind='analysis' if re.search(r'质量问题|农残|药材标准|药材质量',text) else 'origin' if origin.search(text) else 'market' if market.search(text) else 'analysis' if analysis.search(text) else ''
    if not kind:return
    tags=sorted(set(patterns.findall(text)))
    if not tags and not context.search(title):return
    if len(tags)>12:return
    try:
        when=datetime.fromisoformat(row['date'].replace('Z','+00:00')).astimezone(TW)
    except (KeyError,TypeError,ValueError,AttributeError):return
    if when>now or (now-when).days>30:return
    path_date=re.search(r'/(20\d\d)[/-]?([01]\d)[/-]?([0-3]\d)(?:[./_-]|$)',link)
    if path_date and abs(int(path_date.group(1))-when.year)>1:return
    if path_date:
        try:
            if abs((datetime(*map(int,path_date.groups()),tzinfo=TW).date()-when.date()).days)>2:return
        except ValueError:return
    if not tags and not ('药材' in title or '中药' in title):return
    return {'date':when.date().isoformat(),'kind':kind,'source':host,'url':link,'title':CC.convert(title),'herbs':tags,'feed':'gdelt'}
def fetch(key):
    url='https://data.gdeltproject.org/gdeltv3/gal/'+key+'.gal.json.gz'
    try:
        with urlopen(Request(url,headers={'User-Agent':'HerbWatch/1.0 GDELT metadata'}),timeout=14) as r:
            with gzip.GzipFile(fileobj=r) as z:data=z.read(24000001)
        if len(data)>24000000 or not data:return None
        out=[]
        for line in data.splitlines():
            if not re.search(rb'[\xe4-\xe9][\x80-\xbf]{2}',line):continue
            try:
                row=json.loads(line)
                if isinstance(row,dict):
                    item=parse(row,datetime.now(TW))
                    if item:out.append(item)
            except (ValueError,TypeError,AttributeError):continue
        return out
    except (OSError,EOFError,ValueError,TimeoutError):return None
    finally:time.sleep(.35)
def combine(items,now):
    unique=[];links=set();titles=set()
    for it in sorted(items,key=lambda a:a['date'],reverse=True):
        key=re.sub(r'\W','',it['title'])[:34]
        if it['url'] in links or key in titles:continue
        if it['date']<(now-timedelta(days=180)).date().isoformat():continue
        unique.append(it);links.add(it['url']);titles.add(key)
    return unique[:700]
def main():
    now=datetime.now(TW);stored=json.loads(OUT.read_text())
    check='--check' in sys.argv
    if check:
        assert CC.convert('当归')=='當歸' and SIMP.convert('當歸')=='当归'
        for it in stored['items']:
            assert urlsplit(it['url']).scheme=='https' and it['kind'] in {'origin','market','analysis'}
            assert isinstance(it['herbs'],list) and it['title'] and it['source']
    start=datetime.now(timezone.utc)-timedelta(minutes=50)
    start=start.replace(minute=start.minute//15*15+1,second=0,microsecond=0)
    # The GAL archives cluster one minute after each quarter hour.
    keys=[(start-timedelta(minutes=15*i)).strftime('%Y%m%d%H%M00') for i in range(4 if check else 104)]
    retrieved=0;new=[]
    with ThreadPoolExecutor(max_workers=3) as pool:
        for batch in pool.map(fetch,keys):
            if batch is None:continue
            retrieved+=1;new.extend(batch)
    if not retrieved:sys.exit('Index unavailable. Prior news retained.')
    if check:
        print(f"Feed available. Read {retrieved}/{len(keys)} archives. Validated {len(stored['items'])} stored links.")
        return
    if retrieved<len(keys)//2:sys.exit(f'Only {retrieved}/{len(keys)} archives could be read. Prior news retained.')
    data={'checked':now.isoformat(timespec='seconds'),'archives':retrieved,'planned':len(keys),'items':combine(stored['items']+new,now)}
    OUT.write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
    print(f"Read {retrieved}/{len(keys)} GDELT archives. {len(new)} candidate links. {len(data['items'])} unique links retained.")
if __name__=='__main__':main()
