import {lookupInstitution} from '@/lib/nhis-institution';
export async function GET(req:Request){
 const q=new URL(req.url).searchParams;
 const name=q.get('name')??'';
 if(!name.trim()||name.length>80)return Response.json({status:'unavailable',institutions:[]},{status:400});
 const data=await lookupInstitution(name,process.env.NHIS_API_KEY,q.get('city')??'',q.get('district')??'',q.get('address')??'');
 return Response.json(data,{headers:{'Cache-Control':data.status==='unavailable'?'no-store':'public, s-maxage=3600'}});
}
