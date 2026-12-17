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

/** One second of longitudinal following, in drawing units. The vehicle may
 * accelerate, coast or brake. Its stopping envelope stays behind the present
 * position of its leader (or the stop line), even if that leader stops now.
 * The leader's future movement is deliberately not assumed. */
export interface FollowingStep { speed:number; acceleration:number; duration:number }
export function followingAt(p:FollowingStep,elapsed:number):{distance:number;speed:number} {
    const t=Math.max(0,Math.min(p.duration,elapsed));
    return {distance:p.speed*t+p.acceleration*t*t/2,speed:Math.max(0,p.speed+p.acceleration*t)};
}
export function followingStep(free:number,speed:number,limit:number,acceleration:number,braking:number):FollowingStep {
    if(![free,speed,limit,acceleration,braking].every(Number.isFinite)||free< -1e-6||speed<0||limit<=0||acceleration<=0||braking<=0)throw Error('Estado de seguimiento no válido.');
    free=Math.max(0,free);
    const stop=speed*speed/(2*braking);
    if(stop>free+1e-6)throw Error('El vehículo no dispone de su distancia de frenado.');
    // If even a full tick ending at zero would overshoot, brake to the
    // target within this tick, then remain at rest. No backward motion.
    if(speed>0&&speed<=braking&&free<=speed/2){
        const d=Math.max(stop,free),duration=2*d/speed;
        return {speed,acceleration:-speed/duration,duration};
    }
    const min=Math.max(0,speed-braking),max=Math.max(min,Math.min(limit,speed+acceleration));
    const need=(next:number)=>(speed+next)/2+next*next/(2*braking);
    let lo=min,hi=max;
    if(need(max)<=free)lo=max;
    else for(let i=0;i<45;i++){const mid=(lo+hi)/2;if(need(mid)<=free)lo=mid;else hi=mid;}
    if(lo<1e-10&&speed<1e-10)return {speed:0,acceleration:0,duration:1};
    return {speed,acceleration:lo-speed,duration:1};
}
