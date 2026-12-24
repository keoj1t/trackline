import { NextRequest, NextResponse } from 'next/server';

type Place={place_id:number;display_name:string;lat:string;lon:string};

export async function GET(request:NextRequest) {
  const query=request.nextUrl.searchParams.get('q')?.trim();
  if(!query || query.length<3 || query.length>200)return NextResponse.json({error:'Укажите город и район.'},{status:400});
  try {
    const url=new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q',query);url.searchParams.set('format','jsonv2');url.searchParams.set('limit','5');
    const response=await fetch(url,{headers:{'User-Agent':'Trackline/1.0','Accept-Language':request.headers.get('accept-language')||'en'},signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw new Error();
    const items=(await response.json() as Place[]).map(item=>({id:String(item.place_id),name:item.display_name.slice(0,200),point:[Number(item.lon),Number(item.lat)]}));
    if(!items.length)return NextResponse.json({error:'Адрес не найден. Уточните его или поставьте точку на карте.'},{status:404});
    return NextResponse.json({items});
  } catch { return NextResponse.json({error:'Не удалось найти адрес. Можно поставить точку на карте.'},{status:502}); }
}