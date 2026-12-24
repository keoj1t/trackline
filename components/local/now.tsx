'use client';

import Link from 'next/link';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api, useAccount } from '@/lib/local/client';
import type { SearchSummary } from '@/lib/local/types';
import { useI18n } from '@/lib/i18n';

export const getStatusLabel=(status:SearchSummary['status'],t:(key:string)=>string)=>t(`status.${status}`);
export function NowPage() {
  const {t}=useI18n();
  const {user}=useAccount();const router=useRouter();
  const [searches,setSearches]=useState<SearchSummary[]>([]);const [loading,setLoading]=useState(true);
  const [tab,setTab]=useState('active');const [query,setQuery]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState('');
  const load=useCallback(async()=>{try{const data=await api<{searches:SearchSummary[]}>('searches');setSearches(data.searches)}catch(e){setError((e as Error).message)}finally{setLoading(false)}},[]);
  useEffect(()=>{void load();const timer=setInterval(()=>void load(),4000);return()=>clearInterval(timer)},[load,user?.id]);
  const mine=searches.filter(s=>s.isMember&&['active','pending'].includes(s.status));
  const filtered=searches.filter(s=>tab==='review'?s.status==='pending':tab==='mine'?s.isMember||s.creatorId===user?.id:s.status==='active').filter(s=>(s.name+' '+s.area).toLowerCase().includes(query.toLowerCase()));
  async function join(id:string){if(!user){router.push(`/auth?next=${encodeURIComponent(`/searches/${id}`)}`);return}setBusy(id);setError('');try{await api(`searches/${id}/join`,{});router.push(`/searches/${id}`)}catch(e){setError((e as Error).message)}finally{setBusy('')}}
  return <main className="tl-page"><div className="tl-page-title"><div><span className="tl-overline">Trackline</span><h1>{t('now.title')}</h1><p>{t('now.description')}</p></div><Link className="track-primary" href="/searches/new">{t('now.create')}</Link></div>
    <div className="tl-list-toolbar"><div className="tl-tabs"><button className={tab==='active'?'active':''} onClick={()=>setTab('active')}>{t('now.all')}</button>{user&&<button className={tab==='mine'?'active':''} onClick={()=>setTab('mine')}>{t('now.mine')} <span>{mine.length}/3</span></button>}{user?.role==='coordinator'&&<button className={tab==='review'?'active':''} onClick={()=>setTab('review')}>{t('now.review')} <span>{searches.filter(s=>s.status==='pending').length}</span></button>}</div><input className="tl-search-input" aria-label={t('now.search.aria')} placeholder={t('now.search.placeholder')} value={query} onChange={e=>setQuery(e.target.value)}/></div>
    {error&&<p className="tl-feedback tl-error" role="alert">{error}</p>}
    {loading?<div className="tl-empty">{t('now.loading')}</div>:filtered.length?<div className="tl-search-grid">{filtered.map(search=><article className="tl-search-card" key={search.id}><div className="tl-card-top"><span className={`tl-status ${search.status}`}>{getStatusLabel(search.status,t)}</span><span className="tl-muted">{t('now.memberCount').replace('{count}',String(search.memberCount))}</span></div><h2><Link href={`/searches/${search.id}`}>{search.name}</Link></h2><p className="tl-card-location">{search.age!==null?`${t('now.age').replace('{age}',String(search.age))} · `:''}{search.area||t('now.mapPoint')}</p><p className="tl-card-description">{search.description||search.clothing||t('now.noDetails')}</p><div className="tl-card-bottom"><span>{search.creatorName}</span>{search.isMember||user?.role==='coordinator'?<Link className="tl-button" href={`/searches/${search.id}`}>{search.status==='pending'&&user?.role==='coordinator'?t('now.reviewAction'):t('now.open')}</Link>:<button className="tl-button" disabled={busy===search.id} onClick={()=>void join(search.id)}>{busy===search.id?t('now.joining'):t('now.join')}</button>}</div></article>)}</div>:<div className="tl-empty"><h2>{tab==='review'?t('now.empty.review.title'):tab==='mine'?t('now.empty.mine.title'):t('now.empty.active.title')}</h2><p>{tab==='active'?t('now.empty.active.body'):tab==='mine'?t('now.empty.mine.body'):t('now.empty.review.body')}</p>{tab!=='review'&&<Link className="track-secondary" href="/searches/new">{t('now.create')}</Link>}</div>}
  </main>;
}
