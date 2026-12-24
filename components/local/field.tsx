'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '@/lib/local/client';
import { useI18n } from '@/lib/i18n';
import type { Coordinates, SearchDetail } from '@/lib/local/types';

const texts={
  ru:{clue:'Нашёл след',help:'Нужна помощь',start:'Начать маршрут',stop:'Сохранить маршрут',print:'Листовка с QR',consent:'Записывать ваш маршрут и показать его команде?',noGps:'Нет доступа к геолокации.',short:'Маршрут слишком короткий.',queued:'Нет сети. Отправим позже, не закрывайте страницу.',saved:'Отправлено',radius:'Радиус на карте (подсказка, не прогноз)',km:'км',missing:'Пропал человек',seen:'Последний раз видели'},
  kk:{clue:'Із таптым',help:'Көмек керек',start:'Маршрутты бастау',stop:'Маршрутты сақтау',print:'QR парақшасы',consent:'Маршрутыңызды жазып, топқа көрсетуге келісесіз бе?',noGps:'Геолокацияға рұқсат жоқ.',short:'Маршрут тым қысқа.',queued:'Желі жоқ. Кейін жібереміз, бетті жаппаңыз.',saved:'Жіберілді',radius:'Картадағы радиус (болжам емес, бағдар)',km:'км',missing:'Адам жоғалды',seen:'Соңғы рет көрілген'},
  en:{clue:'Found a clue',help:'Need help',start:'Start route',stop:'Save route',print:'Flyer with QR',consent:'Record your route and show it to the team?',noGps:'Location is not available.',short:'The route is too short.',queued:'No connection. We will send it later, keep this page open.',saved:'Sent',radius:'Radius on the map (a hint, not a forecast)',km:'km',missing:'Missing person',seen:'Last seen'},
};

export const radiusKm=(lastSeen:string)=>Math.round(Math.min(30,Math.max(0.5,(Date.now()-Date.parse(lastSeen))/3600000*3))*10)/10;

export function Field({data,onSaved}:{data:SearchDetail;onSaved:()=>Promise<void>}){
  const {locale}=useI18n();
  const t=texts[locale];
  const {search}=data;
  const [status,setStatus]=useState('');
  const [recording,setRecording]=useState(false);
  const watch=useRef<number|null>(null);
  const track=useRef<Coordinates[]>([]);
  const key=`trackline-queue-${search.id}`;
  const active=search.status==='active';

  const flush=useCallback(async()=>{
    let queue:unknown[]=[];
    try{queue=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
    while(queue.length){
      try{await api(`searches/${search.id}/annotations`,queue[0])}catch{return}
      queue.shift();
      localStorage.setItem(key,JSON.stringify(queue));
      setStatus(t.saved);
      await onSaved();
    }
  },[key,search.id,onSaved,t.saved]);

  useEffect(()=>{
    void flush();
    const timer=setInterval(()=>void flush(),15000);
    window.addEventListener('online',flush);
    return()=>{clearInterval(timer);window.removeEventListener('online',flush)};
  },[flush]);
  useEffect(()=>()=>{if(watch.current!==null)navigator.geolocation.clearWatch(watch.current)},[]);

  async function send(payload:object){
    try{
      const queue=JSON.parse(localStorage.getItem(key)||'[]');
      localStorage.setItem(key,JSON.stringify([...queue,payload]));
    }catch{}
    setStatus(t.queued);
    await flush();
  }
  function mark(note:string){
    navigator.geolocation.getCurrentPosition(
      ({coords})=>void send({geometry:{type:'Point',coordinates:[coords.longitude,coords.latitude]},note}),
      ()=>setStatus(t.noGps),
      {enableHighAccuracy:true,timeout:15000},
    );
  }
  function toggle(){
    if(watch.current!==null){
      navigator.geolocation.clearWatch(watch.current);
      watch.current=null;
      setRecording(false);
      if(track.current.length<2){setStatus(t.short);return}
      void send({geometry:{type:'LineString',coordinates:track.current},kind:'covered',note:''});
      return;
    }
    if(!window.confirm(t.consent))return;
    track.current=[];
    setRecording(true);
    watch.current=navigator.geolocation.watchPosition(({coords})=>{
      if(coords.accuracy>50)return;
      if(track.current.length>=500)track.current=track.current.filter((_,index)=>index%2===0);
      track.current.push([coords.longitude,coords.latitude]);
    },()=>setStatus(t.noGps),{enableHighAccuracy:true});
  }
  async function flyer(){
    const page=window.open('','_blank');
    if(!page)return;
    const add=(tag:string,content:string)=>{const node=page.document.createElement(tag);node.textContent=content;page.document.body.append(node)};
    page.document.body.style.cssText='font-family:sans-serif;text-align:center;padding:24px';
    add('h1',t.missing);
    add('h2',search.age===null?search.name:`${search.name}, ${search.age}`);
    add('p',`${t.seen}: ${new Date(search.lastSeen).toLocaleString()} ${search.area}`);
    add('p',search.clothing);
    add('p',search.description);
    const image=page.document.createElement('img');
    image.onload=()=>page.print();
    image.src=await QRCode.toDataURL(window.location.href,{width:240});
    page.document.body.append(image);
  }

  return <section className="tl-card tl-field">
    <div className="tl-field-actions">
      <button className="tl-button" disabled={!active} onClick={()=>mark(t.clue)}>{t.clue}</button>
      <button className="tl-button" disabled={!active} onClick={()=>mark(t.help)}>{t.help}</button>
      <button className="track-primary" disabled={!active&&!recording} onClick={toggle}>{recording?t.stop:t.start}</button>
      <button className="tl-button" onClick={()=>void flyer()}>{t.print}</button>
    </div>
    {search.point&&<p className="tl-muted">{t.radius}: {radiusKm(search.lastSeen)} {t.km}</p>}
    {status&&<p role="status">{status}</p>}
  </section>;
}
