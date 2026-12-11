import {useLayoutEffect,useRef,type InputHTMLAttributes} from 'react';
import {formatRussianPhone} from './formatRussianPhone';

type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'type'> & {
  value:string;
  onChange:(value:string)=>void;
};

/** Keep the caret on the edited digit, including deletion next to mask punctuation. */
export function PhoneInput({value,onChange,...props}:Props){
  const input=useRef<HTMLInputElement>(null),caret=useRef<number|null>(null);
  const formatted=formatRussianPhone(value);
  useLayoutEffect(()=>{if(caret.current!==null){input.current?.setSelectionRange(caret.current,caret.current);caret.current=null;}});
  function update(raw:string,digitsBeforeCaret:number){
    const next=formatRussianPhone(raw);
    const positions=[...next.matchAll(/\d/g)].map(m=>m.index!+1);
    caret.current=digitsBeforeCaret>0?(positions[Math.min(digitsBeforeCaret,positions.length)-1]??next.length):0;
    // Applying immediately also handles a rejected extra digit without a React render.
    if(input.current){input.current.value=next;input.current.setSelectionRange(caret.current,caret.current);}
    onChange(next);
  }
  return <input {...props} ref={input} type="tel" inputMode="tel" autoComplete="tel"
    placeholder="+7 (900) 000-00-00" value={formatted}
    pattern="\+7 \([0-9]{3}\) [0-9]{3}-[0-9]{2}-[0-9]{2}"
    title="Введите полный номер: +7 (900) 000-00-00"
    onChange={e=>{
      const raw=e.target.value,position=e.target.selectionStart??raw.length;
      const count=raw.slice(0,position).replace(/\D/g,'').length;
      const addedPrefix=raw.replace(/\D/g,'').length>0&&!/^[78]/.test(raw.replace(/\D/g,''));
      update(raw,count+(addedPrefix?1:0));
    }}
    onPaste={e=>{
      const text=e.clipboardData.getData('text'),digits=text.replace(/\D/g,'');
      if(digits.length>=10){
        e.preventDefault();
        // A pasted ten-digit national number may itself start with 7 or 8.
        const raw=digits.length===10?'+7'+digits:text;
        update(raw,11);
      }
    }}
    onKeyDown={e=>{
      const field=e.currentTarget,start=field.selectionStart??0,end=field.selectionEnd??start;
      if(start!==end||!['Backspace','Delete'].includes(e.key))return;
      const backwards=e.key==='Backspace';let index=backwards?start-1:start;
      while(index>=2&&index<formatted.length&&!/\d/.test(formatted[index]))index+=backwards?-1:1;
      if(index<2||index>=formatted.length){if(backwards&&formatted==='+7'){e.preventDefault();update('',0);}return;}
      e.preventDefault();
      const before=formatted.slice(0,index).replace(/\D/g,'').length;
      update(formatted.slice(0,index)+formatted.slice(index+1),before);
    }}/>;
}
