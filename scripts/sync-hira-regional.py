"""Read-only HIRA regional stats. Usage: python scripts/sync-hira-regional.py PATH_TO_ENV_FILE"""
import datetime, hashlib, json, pathlib, sys, urllib.parse
import xml.etree.ElementTree as ET
import requests

ENDPOINT = 'https://apis.data.go.kr/B551182/nonPaymentDamtInfoService/getNonPaymentItemSidoCdList'
PORTAL = 'https://www.data.go.kr/data/15001700/openapi.do'
CODES = {'D37300000','EA0020000','EB4140000','EB4210000','EB4320000','EB4410000','EB4550001','EB4820000','HE1010001','HE1350001'}
def main():
    text=pathlib.Path(sys.argv[1]).read_text(encoding='utf-8-sig')
    vals={k.strip():v.strip().strip(chr(34)+chr(39)) for line in text.splitlines() if "=" in line and not line.strip().startswith("#") for k,v in [line.split("=",1)]}
    key=vals.get('HIRA_API_KEY') or vals.get('DATA_GO_KR_SERVICE_KEY')
    assert key
    session=requests.Session(); session.trust_env=False
    r=session.get(ENDPOINT,params={'pageNo':1,'numOfRows':1000,'ServiceKey':urllib.parse.unquote(key)},allow_redirects=False,timeout=60)
    assert r.status_code==200
    root=ET.fromstring(r.content)
    assert root.findtext('.//resultCode')=='00'
    rows=[{child.tag:child.text for child in n} for n in root.findall('.//item')]
    total=int(root.findtext('.//totalCount'))
    assert total==len(rows)
    assert len({x['npayCd'] for x in rows})==total
    def integer(v):
        try:
            n=int(v)
            return n if n>0 else None
        except (ValueError,TypeError):
            return None
    def stats(row,suffix):
        return {name:integer(row.get(field+suffix)) for name,field in [('min','prcMin'),('max','prcMax'),('avg','prcAvg'),('median','middAvg')]}
    selected=[{'code':x['npayCd'],'name':x['npayKorNm'],'stdDate':x['stdDate'],'national':stats(x,'All'),'incheon':stats(x,'Ich')} for x in rows if x['npayCd'] in CODES]
    assert {x['code'] for x in selected}==CODES and len(selected)==len(CODES)
    snapshot={'source':{'endpoint':ENDPOINT,'portalUrl':PORTAL,'request':{'pageNo':1,'numOfRows':1000},'httpStatus':r.status_code,'resultCode':'00','returnedRows':len(rows),'totalCount':total,'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'responseSha256':hashlib.sha256(r.content).hexdigest(),'scope':'전국·인천 지역별 통계 (개별 청구금액 아님)'},'rows':sorted(selected,key=lambda x:x['code'])}
    path=pathlib.Path(__file__).resolve().parent.parent/'data'/'hira-regional-verified.json'
    path.write_text(json.dumps(snapshot,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(f'HTTP 200 / 00, {total} rows, {len(selected)} matched')
if __name__=='__main__':
    try:
        main()
    except Exception as exc:
        print('HIRA verification failed:',type(exc).__name__)
        sys.exit(1)
