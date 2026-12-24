'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, useAccount } from '@/lib/local/client';
import { useI18n } from '@/lib/i18n';

export function LocalProfile() {
  const {user,loading}=useAccount();const router=useRouter();const {t}=useI18n();
  const [name,setName]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  useEffect(()=>{if(user)setName(user.name)},[user?.name]);
  async function save(event:FormEvent){event.preventDefault();setBusy(true);try{await api('profile',{name});window.dispatchEvent(new Event('trackline:session'));setMessage(t('profile.saved'))}catch(error){setMessage((error as Error).message)}finally{setBusy(false)}}
  if(loading)return <main className="tl-page"><p>{t('profile.loading')}</p></main>;
  if(!user)return <main className="tl-page tl-narrow"><h1>{t('profile.title')}</h1><p className="tl-muted">{t('profile.loginHelp')}</p><Link className="track-primary" href="/auth">{t('wizard.login')}</Link></main>;
  return <main className="tl-page tl-narrow"><div className="tl-page-title"><div><span className="tl-overline">{user.role==='coordinator'?t('profile.coordinator'):t('profile.volunteer')}</span><h1>{t('profile.title')}</h1></div></div><section className="tl-card"><form className="tl-form" onSubmit={save}><label>{t('profile.name')}<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={100}/></label><label>{t('profile.email')}<input value={user.email} disabled/></label><button className="track-primary" disabled={busy}>{busy?t('profile.saving'):t('profile.save')}</button>{message&&<p role="status" className="tl-feedback">{message}</p>}</form></section><div className="tl-profile-actions"><Link href="/now">{t('profile.mySearches')}</Link><button onClick={async()=>{await api('logout',{});window.dispatchEvent(new Event('trackline:session'));router.push('/')}}>{t('profile.logout')}</button></div></main>;
}
