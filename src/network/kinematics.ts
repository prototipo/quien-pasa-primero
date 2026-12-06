/** Rest-to-rest triangular/trapezoidal motion, in drawing units. The exact
 * profile is stretched to a whole teaching tick, never exceeding its limits. */
export interface MotionProfile { distance:number; acceleration:number; braking:number; peak:number; accelerate:number; cruise:number; brake:number; duration:number }
export function motionProfile(distance:number,limit:number,acceleration:number,braking:number):MotionProfile {
    if(![distance,limit,acceleration,braking].every(Number.isFinite)||distance<=0||limit<=0||acceleration<=0||braking<=0)throw Error('Perfil cinemático no válido.');
    const peak=Math.min(limit,Math.sqrt(2*distance/(1/acceleration+1/braking)));
    const accelerate=peak/acceleration,brake=peak/braking;
    const cruise=Math.max(0,(distance-peak*(accelerate+brake)/2)/peak);
    return {distance,acceleration,braking,peak,accelerate,cruise,brake,duration:Math.ceil(accelerate+cruise+brake)};
}
export function motionAt(p:MotionProfile,elapsed:number):{distance:number;speed:number} {
    if(elapsed<=0)return {distance:0,speed:0};
    if(elapsed>=p.duration)return {distance:p.distance,speed:0};
    const scale=(p.accelerate+p.cruise+p.brake)/p.duration,t=elapsed*scale;
    if(t<p.accelerate)return {distance:p.acceleration*t*t/2,speed:p.acceleration*t*scale};
    if(t<p.accelerate+p.cruise)return {distance:p.peak*(p.accelerate/2+t-p.accelerate),speed:p.peak*scale};
    const left=Math.max(0,p.accelerate+p.cruise+p.brake-t);
    return {distance:p.distance-p.braking*left*left/2,speed:p.braking*left*scale};
}
