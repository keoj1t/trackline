'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Check, ChevronLeft, MapPin, LoaderCircle } from 'lucide-react';
import { api, useAccount } from '@/lib/local/client';
import type { Coordinates, SearchDraft } from '@/lib/local/types';
import { useI18n } from '@/lib/i18n';
import { SearchCanvas } from './search-canvas';

const steps=['wizard.step.0','wizard.step.1','wizard.step.2','wizard.step.3','wizard.step.4'];
const features=[['child','feature.child'],['dementia','feature.dementia'],['unfamiliar','feature.unfamiliar'],['medical','feature.medical']];
const initial:SearchDraft={name:'',age:null,lastSeen:'',clothing:'',description:'',features:[],area:'',point:null};
export function SearchWizard() {
  const {user}=useAccount();const {t}=useI18n();
  const [draft,setDraft]=useState<SearchDraft>(initial);const [step,setStep]=useState(0);const [reached,setReached]=useState(0);const [hydrated,setHydrated]=useState(false);
  const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [created,setCreated]=useState('');
  const [locating,setLocating]=useState(false);const [places,setPlaces]=useState<Array<{id:string;name:string;point:Coordinates}>>([]);
  useEffect(()=>{try{const saved=sessionStorage.getItem('trackline-search-draft');if(saved)setDraft({...initial,...JSON.parse(saved)})}catch{}setHydrated(true)},[]);
  useEffect(()=>{if(hydrated)sessionStorage.setItem('trackline-search-draft',JSON.stringify(draft))},[draft,hydrated]);
  const update=(value:Partial<SearchDraft>)=>{setDraft(old=>({...old,...value}));setError('')};
  function validate(index:number){
    if(index===0&&(!draft.name.trim()||(draft.age!==null&&(!Number.isInteger(draft.age)||draft.age<0||draft.age>120))))return t('wizard.validation.person');
    if(index===1&&(!draft.lastSeen||Date.parse(draft.lastSeen)>Date.now()))return t('wizard.validation.lastSeen');
    if(index===4&&!draft.area.trim()&&!draft.point)return t('wizard.validation.location');
    return '';
  }
  function next(event:FormEvent){event.preventDefault();const issue=validate(step);if(issue){setError(issue);return}if(step<4){setStep(step+1);setReached(Math.max(reached,step+1));setError('')}else void submit()}
  async function submit(){
    if(!user){setError(t('wizard.validation.login'));return}
    for(let i=0;i<5;i++){const issue=validate(i);if(issue){setStep(i);setError(issue);return}}
    setBusy(true);setError('');
    try{
      let point=draft.point;
      if(!point&&draft.area.trim().length>=3){
        try{const response=await fetch(`/api/maps/geocode?q=${encodeURIComponent(draft.area)}`);if(response.ok){const result=await response.json();point=result.items?.[0]?.point||null}}catch{}
      }
      const [{id}]=await Promise.all([api<{id:string}>('searches',{...draft,point,lastSeen:new Date(draft.lastSeen).toISOString()}),new Promise(resolve=>setTimeout(resolve,650))]);
      sessionStorage.removeItem('trackline-search-draft');setCreated(id);
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  async function findPlace(){setLocating(true);setError('');setPlaces([]);try{const response=await fetch(`/api/maps/geocode?q=${encodeURIComponent(draft.area)}`);const result=await response.json();if(!response.ok)throw new Error(result.error);setPlaces(result.items)}catch(e){setError((e as Error).message)}finally{setLocating(false)}}
  if(!hydrated)return <main className="tl-page tl-wizard"><h1>{t('wizard.title')}</h1><p className="tl-muted">{t('wizard.loading')}</p></main>;
  if(created)return <main className="tl-page tl-narrow"><section className="tl-card tl-submitted"><span className="tl-check"><Check size={28}/></span><h1>{t('wizard.submitted.title')}</h1><p>{t('wizard.submitted.body')}</p><Link className="track-primary" href={`/searches/${created}`}>{t('wizard.open')}</Link><Link className="track-secondary" href="/now">{t('now.title')}</Link></section></main>;
  return <main className={`tl-page tl-wizard${step===4?' tl-wizard-map':''}`}><div className="tl-page-title"><div><span className="tl-overline">{t('wizard.new')}</span><h1>{t('wizard.title')}</h1></div><Link className="tl-muted" href="/now">{t('wizard.all')}</Link></div>
    <div className="tl-step-nav" aria-label={t('wizard.title')}>{steps.map((key,index)=><button key={key} type="button" aria-current={step===index?'step':undefined} disabled={index>reached||busy} onClick={()=>{setStep(index);setError('')}}><span>{index<step?<Check size={15}/>:index+1}</span><b>{t(key)}</b></button>)}</div>
    <section className="tl-card tl-wizard-card"><form onSubmit={next}>
      <div className="tl-step-content" key={step}>
        {step===0&&<><h2>{t('wizard.person.title')}</h2><p className="tl-muted">{t('wizard.person.help')}</p><div className="tl-form"><label htmlFor="subject-name">{t('wizard.name')}<input id="subject-name" autoFocus value={draft.name} onChange={e=>update({name:e.target.value})} placeholder={t('wizard.name.placeholder')} required maxLength={160}/></label><label htmlFor="subject-age">{t('wizard.age')} <span className="tl-optional">{t('wizard.optional')}</span><input id="subject-age" type="number" min={0} max={120} value={draft.age??''} onChange={e=>update({age:e.target.value===''?null:Number(e.target.value)})} placeholder={t('wizard.age.placeholder')}/></label></div></>}
        {step===1&&<><h2>{t('wizard.lastSeen.title')}</h2><p className="tl-muted">{t('wizard.lastSeen.help')}</p><div className="tl-form"><label htmlFor="last-seen">{t('wizard.lastSeen.label')}<input id="last-seen" type="datetime-local" autoFocus value={draft.lastSeen} onChange={e=>update({lastSeen:e.target.value})} required/></label></div></>}
        {step===2&&<><h2>{t('wizard.description.title')}</h2><p className="tl-muted">{t('wizard.description.help')}</p><div className="tl-form"><label htmlFor="clothing">{t('wizard.clothing')}<input id="clothing" autoFocus value={draft.clothing} onChange={e=>update({clothing:e.target.value})} maxLength={1000} placeholder={t('wizard.clothing.placeholder')}/></label><label htmlFor="description">{t('wizard.description.label')}<textarea id="description" rows={4} value={draft.description} onChange={e=>update({description:e.target.value})} maxLength={3000} placeholder={t('wizard.description.placeholder')}/></label></div></>}
        {step===3&&<><h2>{t('wizard.features.title')}</h2><p className="tl-muted">{t('wizard.features.help')}</p><div className="tl-feature-options">{features.map(([value,label])=><label key={value} className={draft.features.includes(value)?'selected':''}><input type="checkbox" checked={draft.features.includes(value)} onChange={()=>update({features:draft.features.includes(value)?draft.features.filter(v=>v!==value):[...draft.features,value]})}/><span>{t(label)}</span><span className="tl-feature-check">{draft.features.includes(value)&&<Check size={16}/>}</span></label>)}</div></>}
        {step===4&&<><h2>{t('wizard.location.title')}</h2><p className="tl-muted">{t('wizard.location.help')}</p><div className="tl-form"><label htmlFor="search-area">{t('wizard.location.label')}<div className="tl-location-input"><input id="search-area" value={draft.area} onChange={e=>{update({area:e.target.value});setPlaces([])}} maxLength={200} placeholder={t('wizard.location.placeholder')}/><button type="button" className="tl-button" disabled={locating||draft.area.trim().length<3} onClick={()=>void findPlace()}>{locating?t('wizard.location.searching'):t('wizard.location.find')}</button></div></label>{places.length>0&&<div className="tl-places">{places.map(place=><button key={place.id} type="button" onClick={()=>{update({area:place.name,point:place.point});setPlaces([])}}><MapPin size={16}/>{place.name}</button>)}</div>}</div><div className="tl-map-instructions"><MapPin size={21}/><div><strong>{t('wizard.location.origin')}</strong><p>{draft.point?`${draft.point[1].toFixed(5)}, ${draft.point[0].toFixed(5)}`:t('wizard.location.dropPoint')}</p></div>{draft.point&&<button type="button" onClick={()=>update({point:null})}>{t('wizard.location.removePoint')}</button>}</div><div className="tl-wizard-canvas"><SearchCanvas point={draft.point} annotations={[]} mode="point" onPoint={point=>update({point})}/></div></>}
      </div>
      {error&&<div className="tl-feedback tl-error" role="alert">{error}{!user&&step===4&&<Link href="/auth?next=%2Fsearches%2Fnew"> {t('wizard.login')}</Link>}</div>}
      <div className="tl-wizard-footer"><button type="button" className="tl-back" disabled={step===0||busy} onClick={()=>{setStep(step-1);setError('')}}><ChevronLeft size={17}/>{t('wizard.back')}</button><span>{t('wizard.stepCount').replace('{current}',String(step+1)).replace('{total}',String(steps.length))}</span><button className="track-primary" disabled={busy}>{busy?<><LoaderCircle className="tl-spinner" size={18}/>{t('wizard.sending')}</>:step===4?t('wizard.submit'):t('wizard.continue')}</button></div>
    </form></section>
  </main>;
}
