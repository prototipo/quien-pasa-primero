/** Transverse work-zone barrier, with stripes geometrically clipped to its face. */
export function roadworkBarrier(id:string,x:number,y:number,angle=0):string {
    return `<g class="roadwork-barrier" data-barrier="${id}" transform="translate(${x} ${y}) rotate(${angle})"><rect x="-13" y="-5" width="26" height="10" fill="white"/><path class="barrier-stripes" d="M-13 1.35L-7.44 -5H-0.8L-9.55 5H-13Z M-7.05 5L1.7 -5H8.34L-0.41 5Z M1.95 5L10.7 -5H13V-.45L8.23 5Z" fill="#c33b32"/><rect x="-13" y="-5" width="26" height="10" fill="none" stroke="#4a3030"/></g>`;
}
