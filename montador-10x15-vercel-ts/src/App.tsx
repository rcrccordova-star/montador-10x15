import React, { useRef, useState, useEffect } from "react";
import jsPDF from "jspdf";

export default function App(): JSX.Element {
  const dpi = 600;
  const widthCm = 15;
  const heightCm = 10;
  const cmToInches = (cm: number) => cm / 2.54;
  const canvasPxWidth = Math.round(cmToInches(widthCm) * dpi);
  const canvasPxHeight = Math.round(cmToInches(heightCm) * dpi);
  const circleMm = 63;
  const circlePx = Math.round((circleMm / 10) * (dpi / 2.54));
  const gap = Math.round(canvasPxWidth * 0.05);
  const totalCirclesWidth = circlePx * 2 + gap;
  const leftX = Math.round((canvasPxWidth - totalCirclesWidth) / 2) + Math.round(circlePx / 2);
  const circle1X = leftX;
  const circle2X = leftX + circlePx + gap;
  const circleY = Math.round(canvasPxHeight / 2);

  const [editorA, setEditorA] = useState<{img: HTMLImageElement | null; scale:number; x:number; y:number}>({img:null, scale:1, x:0, y:0});
  const [editorB, setEditorB] = useState<{img: HTMLImageElement | null; scale:number; x:number; y:number}>({img:null, scale:1, x:0, y:0});
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(()=>{ drawPreview(); }, [editorA, editorB]);

  useEffect(()=>{
    function handler(e: any){
      e.preventDefault();
      setInstallPrompt(e);
    }
    window.addEventListener('beforeinstallprompt', handler);
    return ()=> window.removeEventListener('beforeinstallprompt', handler);
  },[]);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>, which: 'A'|'B'){
    const file = e.target.files?.[0];
    if(!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = ()=>{
      if(which==='A') setEditorA({img, scale:1, x:0, y:0});
      else setEditorB({img, scale:1, x:0, y:0});
    };
    img.src = url;
  }

  function drawPreview(){
    const canvas = canvasRef.current;
    if(!canvas) return;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    drawCircleImage(ctx, editorA, circle1X, circleY, circlePx/2);
    drawCircleImage(ctx, editorB, circle2X, circleY, circlePx/2);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(circle1X, circleY, circlePx/2, 0, Math.PI*2);
    ctx.arc(circle2X, circleY, circlePx/2, 0, Math.PI*2);
    ctx.stroke();
  }

  function drawCircleImage(ctx: CanvasRenderingContext2D, editor: {img: HTMLImageElement | null; scale:number; x:number; y:number}, cx:number, cy:number, r:number){
    if(!editor.img) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI*2);
    ctx.clip();
    const img = editor.img;
    const imgRatio = img.width / img.height;
    let drawW = r*2;
    let drawH = r*2;
    if(imgRatio > 1) drawH = drawW / imgRatio; else drawW = drawH * imgRatio;
    drawW *= editor.scale;
    drawH *= editor.scale;
    const dx = cx - drawW/2 + editor.x;
    const dy = cy - drawH/2 + editor.y;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    ctx.restore();
  }

  function exportJpg(){
    const c = canvasRef.current!;
    c.toBlob((blob)=>{
      if(!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `template_10x15_${Date.now()}.jpg`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/jpeg', 0.95);
  }

  function exportPdf(){
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [150,100] });
    const imgData = canvasRef.current!.toDataURL('image/jpeg', 1.0);
    pdf.addImage(imgData, 'JPEG', 0, 0, 150, 100);
    pdf.save(`template_10x15_${Date.now()}.pdf`);
  }

  function installApp(){
    if(!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then(()=> setInstallPrompt(null));
  }

  return (
    <div style={{fontFamily:'sans-serif', padding:20}}>
      <h1>Montador 10×15 cm (paisagem) — 2 fotos circulares</h1>
      <div style={{display:'flex', gap:10, marginTop:10}}>
        <div style={{padding:10, border:'1px solid #ddd', background:'#fff'}}>
          <label>Foto 1 (esquerda)</label><br/>
          <input type="file" accept="image/*" onChange={(e)=>handleFile(e,'A')} />
        </div>
        <div style={{padding:10, border:'1px solid #ddd', background:'#fff'}}>
          <label>Foto 2 (direita)</label><br/>
          <input type="file" accept="image/*" onChange={(e)=>handleFile(e,'B')} />
        </div>
      </div>

      <div style={{marginTop:20, border:'1px solid #ccc', display:'inline-block', padding:8, background:'#fff'}}>
        <canvas ref={canvasRef} width={canvasPxWidth} height={canvasPxHeight} style={{width:`${widthCm}cm`, height:`${heightCm}cm`, border:'1px solid #ccc'}} />
      </div>

      <div style={{marginTop:12, display:'flex', gap:8}}>
        <button onClick={exportJpg}>Exportar JPG</button>
        <button onClick={exportPdf}>Exportar PDF</button>
        <button onClick={installApp}>Instalar App</button>
      </div>

      <p style={{color:'#666', marginTop:8}}>Arquivo em 600 DPI — pronto para impressão 10×15 cm.</p>
    </div>
  );
}
