/** Identical contiguous two-way accesses. Circular fillets join the road edges to the ring. */
export function roundRoads(arms:number[],outer:number,inner:number,half:number,road:string,edge:string,grass:string,labels=false):string {
    const n=arms.length,fillet=10;
    const cy=-Math.sqrt((outer+fillet)**2-(half+fillet)**2);
    const tx=(half+fillet)*outer/(outer+fillet),ty=cy*outer/(outer+fillet);
    const opening=Math.asin(tx/outer), reach=-outer+18;
    const point=(a:number)=>[outer*Math.cos(a),outer*Math.sin(a)].join(' ');
    let out='';
    for(const d of arms){const angle=d*360/n;out+=`<g class="round-access" transform="rotate(${angle})"><path d="M-${half} -2020H${half}V${cy}A${fillet} ${fillet} 0 0 0 ${tx} ${ty}V${reach}H${-tx}V${ty}A${fillet} ${fillet} 0 0 0 ${-half} ${cy}Z" fill="${road}"/><path d="M${half} -2020V${cy}A${fillet} ${fillet} 0 0 0 ${tx} ${ty} M-${half} -2020V${cy}A${fillet} ${fillet} 0 0 1 ${-tx} ${ty}" stroke="${edge}" stroke-width="1.5" fill="none"/></g>`;}
    out+=`<circle r="${(outer+inner)/2}" fill="none" stroke="${road}" stroke-width="${outer-inner}"/><circle r="${inner}" fill="${grass}" stroke="${edge}" stroke-width="1.5"/>`;
    for(const d of arms){const a=-Math.PI/2+d*2*Math.PI/n,b=a+2*Math.PI/n;
        out+=`<path d="M${point(a+opening)} A${outer} ${outer} 0 0 1 ${point(b-opening)}" stroke="${edge}" stroke-width="1.5" fill="none"/><path transform="rotate(${d*360/n})" d="M0 -2020V${-outer-3}" stroke="${edge}" stroke-width="1.5" stroke-dasharray="10 7"/>`;
        if(labels){const x=207*Math.cos(a)-(half+12)*Math.sin(a),y=207*Math.sin(a)+(half+12)*Math.cos(a);out+=`<text x="${x}" y="${y+4}" font-size="11" text-anchor="middle" font-weight="bold" fill="#253d36">${d+1}</text>`;}
    }
    return out;
}
