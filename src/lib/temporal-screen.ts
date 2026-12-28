import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import type {RawAnswerTuple} from './answers-data';
const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
export const TEMPORAL_SCREEN_RULE='temporal-v2';
const TEMPORAL=/2027|내년|다가오는 해|다음\s*해|27\s*년|홀수\s*(?:년|연도)|짝수\s*(?:년|연도)|출생\s*연도/;
const reviewed:Record<string,{reason:string;kind:string}>={
'676796505c2caa23af462f7add64781c094c7b02fe7b977b0ae373724b545b12':{kind:'CLINIC_SCHEDULE',reason:'내년 운영 일정 문의 안내, 개인 국가검진 적용 조건 아님'},
'c2dd81a9b83e782abacd31e004c8fbf6f6419d2696b33dcd3c59bf31e8ab4e13':{kind:'YEAR_2026',reason:'2026년 짝수 출생·직장가입자 기준 안내'},
'af402d0371f72918a8c54bef48c784b8291e35de80fba2caff658dabb2b037e4':{kind:'PRIVATE_PROMOTION',reason:'민간 종합검진 행사 제목의 2027'},
'aa9b05c53cbd8f52165ebaf428d47bcbaebe3620563f6c6e5728027cb43132bf':{kind:'YEAR_2026',reason:'2026년 짝수 출생 기준'},
'82dcb3b4e61d7fe4a495fa817b111d054634f49e5ce770b8cc11fd66b5562b33':{kind:'PRIVATE_PACKAGE',reason:'민간 예약상품 연도'},
'b4a9d59394b1c731f1bab6156842357576f19a2b7442f839712b1fef775b1f1d':{kind:'YEAR_2026',reason:'2026년 짝수 출생 기준'},
'2065fc41a9736d8850b03295adf31fccb05c9aad8c0fabe71b6d8648d7419f6e':{kind:'GENERIC_PARITY',reason:'일반 홀짝 조건, 2027년 적용을 명시하지 않음'},
'619e61faf72767ce467e0a86d7a0ade7d72206918f8f90028ca4b9241104e0d7':{kind:'CLINIC_SCHEDULE',reason:'내년 센터 운영 기간 확인 권유'},
'f70bab7af237d6aba909285c20d8bf5d641092cc1039b46eaa9644f720c5c594':{kind:'YEAR_2026',reason:'2026년 짝수 출생 기준'},
'1cd698666c1d6a3dc4bf7ff875014942bd317b278e1ceed36020c36c2c044634':{kind:'URL_ID',reason:'2027은 지도 URL의 숫자 식별자'},
};
export function screenTemporalAnswers(raw:RawAnswerTuple[]) {
  return raw.map(([text,slug,week])=>{
    const hash=sha(text);const cleaned=text.replace(/https?:\/\/[^\s)]+/g,' ');
    const temporal=TEMPORAL.test(cleaned);
    const urlLiteral=!temporal && text.includes('2027') && !cleaned.includes('2027');
    const manual=(temporal||urlLiteral)?reviewed[hash]:undefined;
    return {hash,slug,week,temporal,urlLiteral,year2027:cleaned.includes('2027'),nhisMention:/(국가|공단)[^.\n]{0,8}(검진|암)|(건강보험|국민건강)[^.\n]{0,12}검진|일반\s?(건강\s?)?검진/.test(cleaned),personalCondition:/(출생\s*연도|홀수|짝수|\d{2}\s*세|비사무직|사무직|고위험군|직장가입|대상자)/.test(cleaned),reason:manual?.reason ?? (temporal||urlLiteral?'시간 관련 후보 문맥 검토 필요':'지정된 시간 표현 미검출; 1차 자동 검사 기준'),classification:manual?.kind ?? (temporal||urlLiteral?'REVIEW_REQUIRED':'NO_TEMPORAL_MATCH'),semanticStatus:'not_full_reviewed' as const};
  });
}
export function loadTemporalScreen(dataDir=path.join(process.cwd(),'data')) {
 const raw=JSON.parse(fs.readFileSync(path.join(dataDir,'answers.json'),'utf8')) as RawAnswerTuple[];
 return screenTemporalAnswers(raw);
}
