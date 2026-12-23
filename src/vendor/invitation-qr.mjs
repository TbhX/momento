/*! QR Code Generator for JavaScript, Copyright (c) 2009 Kazuhiko Arase, MIT license https://opensource.org/licenses/MIT */
import qrcode from 'qrcode-generator';

export function invitationQR(url){
 const qr=qrcode(0,'M');
 qr.addData(url,'Byte');
 qr.make();
 const n=qr.getModuleCount(),size=n+8;
 // Four blank modules on every side. Only numeric coordinates enter the SVG.
 let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 }
 return '<svg role="img" aria-label="QR code du lien Momento" viewBox="0 0 '+size+' '+size+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#24172b" d="'+path+'"/></svg>';
}
