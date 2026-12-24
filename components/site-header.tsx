'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { Brand } from '@/components/brand';
import { LanguageSwitcher } from '@/components/language-switcher';
import { api, useAccount } from '@/lib/local/client';
import type { Notification } from '@/lib/local/types';
import { useI18n } from '@/lib/i18n';

export function SiteHeader() {
  const pathname = usePathname();
  const { locale,t } = useI18n();
  const { user } = useAccount();
  const [notifications,setNotifications]=useState<Notification[]>([]);
  const [open,setOpen]=useState(false);
  useEffect(() => {
    if(!user)return;
    let alive=true;
    const load=()=>void api<{notifications:Notification[]}>('notifications').then(data=>{if(alive)setNotifications(data.notifications)}).catch(()=>undefined);
    load();const timer=setInterval(load,4000);
    return()=>{alive=false;clearInterval(timer)};
  }, [user?.id]);
  const labels=[t('now.title'),t('now.create'),t('profile.title'),t('auth.login')];
  const links = [{ href: '/', label: 'Track' }, { href: '/now', label: labels[0] }, { href: '/searches/new', label: labels[1] }];
  return <header className="track-header"><div className="track-header-inner">
    <Brand />
    <nav className="track-nav" aria-label={t('nav.main')}>{links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href || (link.href==='/now'&&pathname.startsWith('/searches/')&&pathname!=='/searches/new') ? 'page' : undefined}>{link.label}</Link>)}</nav>
    <div className="track-header-actions"><LanguageSwitcher />{user&&<div className="notice-wrap"><button className="notice-button" aria-label={t('notifications.aria')} aria-expanded={open} onClick={()=>{setOpen(!open);if(!open){void api('notifications',{});setNotifications(items=>items.map(item=>({...item,read:true})))}}}><Bell size={19}/>{notifications.some(item=>!item.read)&&<span className="notice-count">{notifications.filter(item=>!item.read).length}</span>}</button>{open&&<div className="notice-panel"><strong>{t('notifications.title')}</strong>{notifications.length?notifications.slice(0,12).map(item=><Link key={item.id} href={`/searches/${item.searchId}`} onClick={()=>setOpen(false)}>{item.body}<small>{new Date(item.createdAt).toLocaleString(locale==='en'?'en-US':locale==='kk'?'kk-KZ':'ru-RU')}</small></Link>):<p>{t('notifications.empty')}</p>}</div>}</div>}<Link className="track-account" href={user ? '/profile' : '/auth'} aria-current={pathname === '/auth' || pathname === '/profile' ? 'page' : undefined}>{user ? labels[2] : labels[3]}</Link></div>
  </div></header>;
}
