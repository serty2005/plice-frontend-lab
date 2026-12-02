import { Check, LogOut, Moon, Sun, UserRound } from 'lucide-react';
import { useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { supportedLocales } from '../i18n/locales';
import { useUserProfile } from './UserProfileProvider';
import Popover from '../ui/Popover';

/** Профиль сохраняет язык/тему; logout выполняет серверный AuthGate. */
export default function ProfileMenu() {
 const {locale,setLocale,identity,theme,setTheme}=useUserProfile(); const {t}=useI18n(); const [open,setOpen]=useState(false); const ref=useRef<HTMLButtonElement>(null);
 return <>
  <button ref={ref} type="button" className="ui-header-button" aria-label={open?t('profile.closeMenu'):t('profile.openMenu')} aria-expanded={open} aria-haspopup="menu" onClick={()=>setOpen((value)=>!value)}><UserRound className="h-4 w-4"/></button>
  <Popover open={open} anchorRef={ref} onClose={()=>setOpen(false)} align="end" role="menu" className="ui-popover">
   <div className="border-b border-pos-border px-4 py-2"><p className="font-medium">{identity?.name??t('profile.userName')}</p><p className="text-xs text-pos-text-secondary">{identity?.role_name??t('profile.rolePlaceholder')}</p></div>
   <p className="px-4 pt-2 text-xs text-pos-text-secondary">{t('profile.language')}</p>
   {supportedLocales.map((item)=><button key={item} type="button" role="menuitemradio" aria-checked={locale===item} className="ui-menu-item" onClick={()=>setLocale(item)}><span className="flex-1">{t(`profile.locales.${item}`)}</span>{locale===item?<Check className="h-4 w-4"/>:null}</button>)}
   <div className="my-1 border-t border-pos-border"/>
   <button type="button" role="menuitem" className="ui-menu-item" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun className="h-4 w-4"/>:<Moon className="h-4 w-4"/>}{t(theme==='dark'?'workspace.lightTheme':'workspace.darkTheme')}</button>
   <button type="button" role="menuitem" className="ui-menu-item" onClick={()=>{setOpen(false);window.dispatchEvent(new Event('cloud-auth-logout'));}}><LogOut className="h-4 w-4"/>{t('profile.logout')}</button>
  </Popover>
 </>;
}
