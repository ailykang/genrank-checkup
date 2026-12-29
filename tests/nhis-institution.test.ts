import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupInstitution,parseInstitutionResponse} from '../src/lib/nhis-institution';
const item=(id:string,city='11',district='680',address='서울 강남구 1')=>`<item><hmcNm>테스트 병원</hmcNm><hmcNo>${id}</hmcNo><siDoCd>${city}</siDoCd><siGunGuCd>${district}</siGunGuCd><locAddr>${address}</locAddr><hmcTelNo>1234</hmcTelNo></item>`;
const xml=(items:string[],total=items.length)=>`<response><header><resultCode>00</resultCode></header><body><items>${items.join('')}</items><totalCount>${total}</totalCount></body></response>`;
test('exact name, location and address; incomplete results not considered absence',()=>{
 assert.equal(parseInstitutionResponse(xml([item('1')]),'테스트병원','11','680','서울 강남구 1').status,'matched');
 assert.equal(parseInstitutionResponse(xml([item('1')]),'테스트병원','11','999').status,'location-mismatch');
 assert.equal(parseInstitutionResponse(xml([item('1')]),'테스트병원','11','680','서울 강남구 2').status,'location-mismatch');
 assert.equal(parseInstitutionResponse(xml([item('1'),item('2')]),'테스트병원').status,'ambiguous');
 assert.equal(parseInstitutionResponse(xml([]),'테스트병원').status,'not-found');
 assert.equal(parseInstitutionResponse(xml([item('1')],2),'테스트병원').status,'unavailable');
 assert.equal(parseInstitutionResponse(xml([item('1')]),'테스트').status,'not-found');
});
test('no key, timeout, malformed response stay unavailable',async()=>{
 assert.equal((await lookupInstitution('테스트',undefined)).status,'unavailable');
 assert.equal((await lookupInstitution('테스트','dummy','','','',async()=>{throw new Error('timeout')})).status,'unavailable');
 assert.equal((await lookupInstitution('테스트','dummy','','','',async()=>new Response('bad'))).status,'unavailable');
});
