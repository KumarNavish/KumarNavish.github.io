// Natural interpolating spline in tension. Units of t are material length.
// g'''' - (tau/beta)g'' = 0 on each interval. g'' is zero at the
// ends and continuous at constraints. Matching g' gives a tridiagonal system.
export function solve(pins, tau = 1, beta = 625) {
  const n = pins.length, k = Math.sqrt(tau/beta)
  if (!n || !(tau >= 0 && beta > 0 && isFinite(k))) throw RangeError("Invalid constraints or energy")
  const p = pins.map(({t,x,y})=>({t,x,y}))
  const M = new Float64Array(n), N = new Float64Array(n), U = new Float64Array(n)
  const intervals = []
  for(let i=0; i<n; i++) {
    const a=p[i], b=p[i+1]
    if(![a.x,a.y,a.t].every(Number.isFinite)) throw RangeError("Expected finite t, x, y")
    if(!b) break
    const h=b.t-a.t, z=h*k, q=z*z
    if(!(h>0)) throw RangeError("Pins must increase in t")
    const d=z<.01 ? h*(1/3-q/45+2*q*q/945) : (1/Math.tanh(z)-1/z)/k
    const e=z<.01 ? h*(1/6-7*q/360+31*q*q/15120) : (1/z-1/Math.sinh(z))/k
    intervals.push({h,z,d,e,x:(b.x-a.x)/h,y:(b.y-a.y)/h})
  }
  for(let i=1;i<n-1;i++){
    const a=intervals[i-1], b=intervals[i], diag=a.d+b.d-a.e*U[i-1]
    U[i]=b.e/diag
    M[i]=(b.x-a.x-a.e*M[i-1])/diag
    N[i]=(b.y-a.y-a.e*N[i-1])/diag
  }
  for(let i=n-2;i>0;i--){
    M[i]-=U[i]*M[i+1]; N[i]-=U[i]*N[i+1]
  }
  function basis(u,h,z) {
    if(z<.01) return h*h*u*(u*u-1)*(1/6+z*z*(3*u*u-7)/360)
    const f=z>40 ? Math.exp(z*(u-1)) * -Math.expm1(-2*z*u) : Math.sinh(z*u)/Math.sinh(z)
    return (f-u)/(k*k)
  }
  return function at(t) {
    let i=0,r=n-1
    if(t<=p[0].t) return {...p[0]}
    if(t>=p[r].t) return {...p[r]}
    while(r>i+1){let j=(i+r)>>1; if(p[j].t<=t)i=j;else r=j}
    const {h,z}=intervals[i], a=p[i], b=p[r], u=(t-a.t)/h
    const l=basis(1-u,h,z), m=basis(u,h,z)
    return {t,x:a.x+u*(b.x-a.x)+M[i]*l+M[r]*m,y:a.y+u*(b.y-a.y)+N[i]*l+N[r]*m}
  }
}

// The inverse-energy metric gives exponential relaxation toward equilibrium.
// Each release excites exactly the difference between consecutive minimisers.
// Differences vanish at every remaining pin. Superposition is exact because
// interpolation is linear. Re-express on the union mesh to evaluate only once.
export function relax(active, releases, time, tau=1, beta=625) {
  const equilibrium=solve(active,tau,beta)
  const recent=releases.filter(r=>r.time<=time && time-r.time<1.45).sort((a,b)=>b.time-a.time)
  if(!recent.length) return equilibrium
  const mesh=active.slice(), free=recent.map(({pin})=>equilibrium(pin.t))
  let after=equilibrium
  for(let j=0;j<recent.length;j++){
    const {time:start,pin}=recent[j], age=time-start
    const weight=Math.exp(-5.4*age)*(1-Math.max(0,(age-1.25)/.2))
    mesh.push(pin); mesh.sort((a,b)=>a.t-b.t)
    const before=solve(mesh,tau,beta)
    for(let i=j;i<free.length;i++){
      const q=free[i], a=before(q.t), b=after(q.t)
      q.x+=weight*(a.x-b.x); q.y+=weight*(a.y-b.y)
    }
    after=before
  }
  return solve(active.concat(free).sort((a,b)=>a.t-b.t),tau,beta)
}

// Exact critical damping in the stroke's material coordinate. Pixel positions
// are never filtered independently, so the pin stays on the handwritten trace.
export function damped(position,velocity,goal,seconds,omega=33){
  const d=position-goal,b=velocity+omega*d,a=Math.exp(-omega*seconds)
  return {position:goal+(d+b*seconds)*a,velocity:(velocity-b*omega*seconds)*a}
}
