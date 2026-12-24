'use client';

import { useState } from 'react';
import type { FeatureCollection } from 'geojson';
import { useI18n } from '@/lib/i18n';
import type { Coordinates, LocalUser, Sector, SearchDetail } from '@/lib/local/types';

const texts={
  ru:{title:'Секторы',done:'проверено',free:'Свободен',taken:'В работе',checked:'Проверен',share:'Поделиться',copied:'Ссылка скопирована',hint:'Нажмите, чтобы взять сектор, ещё раз — отметить проверенным. Север сверху.',noPoint:'Секторы появятся, когда у поиска есть точка на карте.'},
  kk:{title:'Секторлар',done:'тексерілді',free:'Бос',taken:'Жұмыста',checked:'Тексерілген',share:'Бөлісу',copied:'Сілтеме көшірілді',hint:'Секторды алу үшін басыңыз, тексерілді деп белгілеу үшін қайта басыңыз. Солтүстік жоғарыда.',noPoint:'Картада нүкте болғанда секторлар пайда болады.'},
  en:{title:'Sectors',done:'searched',free:'Free',taken:'In progress',checked:'Searched',share:'Share',copied:'Link copied',hint:'Tap to take a sector, tap again to mark it searched. North is up.',noPoint:'Sectors appear once the search has a point on the map.'},
};
export const hiddenText={ru:'Видно после присоединения',kk:'Қосылғаннан кейін көрінеді',en:'Visible after joining'};

export function sectorGrid(point:Coordinates|null,sectors:Sector[]):FeatureCollection{
  if(!point)return {type:'FeatureCollection',features:[]};
  const height=250/111320;
  const width=height/Math.cos(point[1]*Math.PI/180);
  return {type:'FeatureCollection',features:Array.from({length:16},(_,index)=>{
    const west=point[0]+(index%4-2)*width;
    const north=point[1]+(2-Math.floor(index/4))*height;
    return {type:'Feature',properties:{status:sectors.find(item=>item.index===index)?.status||'free'},geometry:{type:'Polygon',coordinates:[[[west,north],[west+width,north],[west+width,north-height],[west,north-height],[west,north]]]}};
  })};
}

type Props={data:SearchDetail;user:LocalUser;busy:boolean;onChange:(index:number,status:string)=>void};

export function Sectors({data,user,busy,onChange}:Props){
  const {locale}=useI18n();
  const t=texts[locale];
  const [copied,setCopied]=useState(false);
  const active=data.search.status==='active';
  const percent=Math.round(data.sectors.filter(item=>item.status==='done').length/16*100);
  async function share(){
    try{await navigator.clipboard.writeText(window.location.href);setCopied(true)}catch{}
  }
  return <section className="tl-card tl-sectors">
    <div className="tl-sectors-head"><h2>{t.title}</h2><strong>{percent}% {t.done}</strong><button className="tl-button" onClick={()=>void share()}>{copied?t.copied:t.share}</button></div>
    {!data.search.point?<p className="tl-muted">{t.noPoint}</p>:<>
      <p className="tl-muted">{t.hint}</p>
      <div className="tl-sector-grid">{Array.from({length:16},(_,index)=>{
        const sector=data.sectors.find(item=>item.index===index);
        const locked=Boolean(sector&&sector.userId!==user.id&&user.role!=='coordinator');
        const next=!sector?'taken':sector.status==='taken'?'done':'free';
        return <button key={index} className={sector?.status||'free'} disabled={busy||!active||locked} onClick={()=>onChange(index,next)}>
          <b>{'ABCD'[Math.floor(index/4)]}{index%4+1}</b>
          <span>{!sector?t.free:sector.status==='taken'?t.taken:t.checked}</span>
          {sector&&<small>{sector.userName}</small>}
        </button>;
      })}</div>
    </>}
  </section>;
}
