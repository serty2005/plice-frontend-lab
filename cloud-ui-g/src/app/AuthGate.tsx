import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { changeCloudPassword, currentIdentity, loginCloud, logoutCloud, type CloudIdentity } from '../features/auth';
import { useI18n } from '../shared/i18n/I18nProvider';
import { useUserProfile } from '../shared/profile/UserProfileProvider';
import Button from '../shared/ui/Button';
import Field from '../shared/ui/Field';
import { useNavigationGuard } from '../shared/navigation/DraftGuard';

type Status='loading'|'logging-out'|'anonymous'|'ready'|'password';

/** Opaque cookie bootstrap закрывает shell до /auth/me; logout подтверждается сервером. */
export default function AuthGate({children}:{children:ReactNode}){
 const {t}=useI18n();const {setIdentity,identity}=useUserProfile();const identityRef=useRef(identity);identityRef.current=identity;const {requestNavigation}=useNavigationGuard();const [status,setStatus]=useState<Status>('loading');const [error,setError]=useState('');const logoutPending=useRef(false);const generation=useRef(0);
 const apply=(identity:CloudIdentity|null)=>{setIdentity(identity);setStatus(identity?.must_change_password?'password':identity?'ready':'anonymous');};
 useEffect(()=>{if(import.meta.env.MODE==='test'){setStatus('ready');return;}let active=true;const own=++generation.current;void currentIdentity().then((identity)=>{if(active&&own===generation.current)apply(identity);}).catch(()=>{if(active&&own===generation.current)apply(null);});return()=>{active=false;};},[]);
 useEffect(()=>{const required=()=>{generation.current++;setIdentity(null);setStatus(logoutPending.current?'logging-out':'anonymous');};const logout=()=>requestNavigation(()=>{if(logoutPending.current)return;logoutPending.current=true;const own=++generation.current;const previous=identityRef.current;setStatus('logging-out');void logoutCloud().then(()=>{setError('');apply(null);}).catch(()=>{setError(t('workspace.logoutError'));apply(own===generation.current?previous:null);}).finally(()=>{logoutPending.current=false;});});window.addEventListener('cloud-auth-required',required);window.addEventListener('cloud-auth-logout',logout);return()=>{window.removeEventListener('cloud-auth-required',required);window.removeEventListener('cloud-auth-logout',logout);};},[requestNavigation,t]);
 // Новый login ждёт завершения logout: поздний Set-Cookie не может удалить новую сессию.
 if(status==='loading'||status==='logging-out')return <main className="grid min-h-screen place-items-center bg-pos-surface text-pos-text-secondary" aria-busy="true">{t('auth.loading')}</main>;
 if(status==='anonymous')return <Login onSuccess={apply}/>;
 if(status==='password')return <PasswordChange onDone={()=>{setIdentity((identity)=>identity?{...identity,must_change_password:false}:identity);setStatus('ready');}}/>;
 return <>{error?<div role="alert" className="fixed right-4 top-14 z-[80] max-w-sm rounded border border-pos-danger bg-pos-surface px-4 py-2 text-pos-danger">{error}</div>:null}{children}</>;
}

function AuthLayout({title,description,children}:{title:string;description:string;children:ReactNode}){
 return <main className="grid min-h-[100dvh] place-items-center bg-pos-sidebar p-4"><section className="w-full max-w-[440px] rounded border border-pos-border bg-pos-surface p-6"><div className="mb-6 flex items-center gap-2"><img src="/brand/plice-mark.svg" alt="" className="h-8 w-7"/><span className="text-xl font-semibold">Plice <span className="text-xs text-pos-accent">Cloud</span></span></div><h1 className="text-xl font-semibold">{title}</h1><p className="mb-5 mt-1 text-pos-text-secondary">{description}</p>{children}</section></main>;
}

function Login({onSuccess}:{onSuccess:(identity:CloudIdentity)=>void}){
 const {t}=useI18n();const [login,setLogin]=useState('');const [password,setPassword]=useState('');const [loading,setLoading]=useState(false);const pending=useRef(false);const [error,setError]=useState('');
 const submit=async(event:FormEvent)=>{event.preventDefault();if(pending.current)return;pending.current=true;setLoading(true);setError('');try{onSuccess(await loginCloud(login,password));}catch{setError(t('auth.invalidCredentials'));}finally{pending.current=false;setLoading(false);}};
 return <AuthLayout title={t('auth.title')} description={t('auth.subtitle')}><form onSubmit={submit} className="space-y-4"><Field htmlFor="cloud-login" label={t('auth.login')}><input id="cloud-login" className="ui-input" autoComplete="username" value={login} onChange={(event)=>setLogin(event.target.value)} required/></Field><Field htmlFor="cloud-password" label={t('auth.password')}><input id="cloud-password" className="ui-input" type="password" autoComplete="current-password" value={password} onChange={(event)=>setPassword(event.target.value)} required/></Field>{error?<p role="alert" className="text-pos-danger">{error}</p>:null}<Button type="submit" variant="primary" className="w-full" disabled={loading}>{t(loading?'auth.submitting':'auth.submit')}</Button></form></AuthLayout>;
}

function PasswordChange({onDone}:{onDone:()=>void}){
 const {t}=useI18n();const [current,setCurrent]=useState('');const [next,setNext]=useState('');const [error,setError]=useState('');const [loading,setLoading]=useState(false);const pending=useRef(false);
 const submit=async(event:FormEvent)=>{event.preventDefault();if(pending.current)return;pending.current=true;setLoading(true);setError('');try{await changeCloudPassword(current,next);onDone();}catch{setError(t('auth.passwordChangeError'));}finally{pending.current=false;setLoading(false);}};
 return <AuthLayout title={t('auth.changeTitle')} description={t('auth.changeBody')}><form onSubmit={submit} className="space-y-4"><Field htmlFor="cloud-current-password" label={t('auth.currentPassword')}><input id="cloud-current-password" className="ui-input" type="password" autoComplete="current-password" value={current} onChange={(event)=>setCurrent(event.target.value)} required/></Field><Field htmlFor="cloud-new-password" label={t('auth.newPassword')}><input id="cloud-new-password" className="ui-input" type="password" autoComplete="new-password" value={next} onChange={(event)=>setNext(event.target.value)} minLength={8} required/></Field>{error?<p role="alert" className="text-pos-danger">{error}</p>:null}<Button type="submit" variant="primary" className="w-full" disabled={loading}>{t(loading?'auth.submitting':'auth.changeSubmit')}</Button></form></AuthLayout>;
}
