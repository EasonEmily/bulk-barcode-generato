'use client';
import {Field,PrimaryAction} from '@/components/Layout';
import type {uiStringsFor} from '@/lib/ui-strings';
import {useState} from 'react';
export function MessageForm({t}:{t:ReturnType<typeof uiStringsFor>}){
 const [status,setStatus]=useState(''); const [sending,setSending]=useState(false);
 return <form className="composer message" data-shipsite-contact="" onSubmit={async e=>{
 e.preventDefault(); if(sending)return; const form=e.currentTarget; setSending(true); setStatus(t.msgSending);
 try{const res=await fetch('/api/_site/contact',{method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
 if(!res.ok)throw Error();setStatus(t.msgStored);form.reset()}catch{setStatus(t.msgFailed)}finally{setSending(false)}
 }}><Field label={t.msgName} htmlFor="sender"><input name="name" id="sender" autoComplete="name" required maxLength={80}/></Field><Field label={t.msgEmail} htmlFor="reply"><input name="email" id="reply" type="email" required autoComplete="email" maxLength={254}/></Field>
 <Field label={t.msgText} htmlFor="question"><textarea name="message" id="question" rows={6} required maxLength={4000}/></Field>
 <PrimaryAction type="submit" disabled={sending} aria-busy={sending}>{sending?t.msgSending:t.msgSend}</PrimaryAction>
 <p data-shipsite-status="" role="status" aria-live="polite">{status}</p></form>
}
