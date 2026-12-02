/** Shared transverse roadwork barricade. Stripe clipping is local and unique per drawing. */
export function roadworkBarrier(id:string,x:number,y:number,angle=0):string {
    const clip=`barrier-clip-${id}`;
    return `<g class="roadwork-barrier" transform="translate(${x} ${y}) rotate(${angle})"><rect x="-13" y="-5" width="26" height="10" fill="white"/><defs><clipPath id="${clip}"><rect x="-13" y="-5" width="26" height="10"/></clipPath></defs><path class="barrier-stripes" clip-path="url(#${clip})" d="M-12 4L-5 -4 M-3 4L4 -4 M6 4L13 -4" stroke="#c33b32" stroke-width="5"/><rect x="-13" y="-5" width="26" height="10" fill="none" stroke="#4a3030"/></g>`;
}
