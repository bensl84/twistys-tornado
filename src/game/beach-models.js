// The same low-poly parts serve every instance of each seaside pickup.
// Pure white selects the per-instance paint color. Cream stays constant.
function beachModels(THREE, push, merge, T) {
  const paint=0xffffff, white=0xfff8e8, blue=0x073a61, wood=0xb65935, sun=0xffbc19;
  const box=(w,h,d,c,x,y,z,angle=0) => push(new THREE.BoxGeometry(w,h,d).rotateZ(angle),c,T(x,y,z));
  const pole=(r,h,c,x,y,z) => push(new THREE.CylinderGeometry(r,r,h,8),c,T(x,y,z));
  const oval=(w,h,d,c,x,y,z) => push(new THREE.SphereGeometry(1,10,6).scale(w,h,d),c,T(x,y,z));
  function vessel(size,decks) {
    const s=size/10;
    oval(5*s,1.12*s,1.7*s,blue,0,.26*s,0);
    oval(4.96*s,.85*s,1.68*s,white,0,.77*s,0);
    box(8*s,.16*s,3*s,paint,0,1.23*s,0);
    for(let i=0;i<decks;i++) {
      const width=(7-i*.8)*s;
      box(width,.66*s,2.65*s,white,0,(1.6+i*.66)*s,0);
      box(width*.98,.28*s,2.68*s,blue,0,(1.65+i*.66)*s,0);
      for(let j=-2;j<=2;j++) box(.1*s,.32*s,2.7*s,white,j*.84*s,(1.65+i*.66)*s,0);
    }
    if(decks>2) for(const x of [-1.35,0,1.35]) {
      pole(.48*s,1.42*s,0xf64126,x*s,4.75*s,0);
      pole(.49*s,.3*s,blue,x*s,5.45*s,0);
    }
    return merge();
  }
  return {
    beachball() {
      for(let i=0;i<6;i++) push(new THREE.SphereGeometry(.235,3,7,i*TAU/6,TAU/6).rotateZ(.8),
        i%2?white:[paint,sun,0x008bfb][i/2],T(0,.22,0));
      return merge();
    },
    pail() {
      push(new THREE.CylinderGeometry(.24,.17,.42,9),paint,T(0,.21,0));
      pole(.25,.06,white,0,.4,0);
      push(new THREE.TorusGeometry(.225,.024,4,10,Math.PI),sun,T(0,.37,0));
      return merge();
    },
    float() {
      for(let i=0;i<8;i++) push(new THREE.TorusGeometry(.29,.105,6,3,TAU/8)
        .rotateZ(i*TAU/8).rotateX(Math.PI/2),i%2?white:paint,T(0,.095,0));
      return merge();
    },
    surfboard() {
      oval(.245,.08,.62,paint,0,.09,0);
      oval(.05,.085,.57,white,0,.095,0);
      return merge();
    },
    parasol() {
      pole(.034,1.75,wood,0,.88,0);
      for(let i=0;i<10;i++) push(new THREE.CylinderGeometry(.04,1,.49,2,1,false,i*TAU/10,TAU/10),
        i%2?paint:white,T(0,1.47,0));
      pole(.065,.1,sun,0,1.76,0);
      return merge();
    },
    jetski() {
      oval(1.26,.31,.48,blue,0,.17,0);
      oval(1.24,.28,.46,paint,0,.36,0);
      oval(.54,.17,.34,blue,-.32,.62,0);
      box(.39,.62,.65,white,.48,.65,0,.45);
      box(.14,.12,.89,blue,.29,.99,0);
      return merge();
    },
    kiosk() {
      box(2.6,2.3,1.95,paint,0,1.16,0);
      box(2.24,1,2,blue,0,1.52,0);
      box(2.55,.14,2.42,white,0,1,0);
      for(let i=-3;i<=3;i++) box(.44,.38,2.65,i%2?white:paint,i*.44,2.43,0);
      return merge();
    },
    palm() {
      push(new THREE.CylinderGeometry(.13,.26,4,7).rotateZ(.13),wood,T(.24,2,0));
      for(let i=0;i<8;i++) {
        const a=i*TAU/8;
        push(new THREE.SphereGeometry(1,7,4).scale(1.33,.15,.44).rotateZ(i%2?-.48:.19)
          .translate(1,0,0).rotateY(a),i%2?0x078857:0x75c52d,T(0,3.93,0));
      }
      return merge();
    },
    lifeguard() {
      for(const x of [-1,1]) for(const z of [-1,1]) box(.16,3,.16,wood,x,1.5,z);
      box(3.9,.22,3.85,white,0,2.5,0);
      box(3,1.38,3,0xe93932,0,3.26,0);
      box(3,1,3,blue,0,4.4,0);
      box(3.8,.35,3.8,white,0,5,0);
      box(.92,.27,3.1,white,0,3.3,0); box(.27,.92,3.1,white,0,3.3,0);
      return merge();
    },
    catamaran() {
      for(const z of [-1.14,1.14]) oval(3.88,.58,.51,paint,0,.21,z);
      box(5,.25,2.5,white,0,.62,0); pole(.1,6.9,blue,0,3.8,0);
      for(let i=0;i<2;i++) {
        const shape=new THREE.Shape();
        shape.moveTo(.2,1); shape.lineTo(3.18,1); shape.lineTo(.2,i?6.94:5.5);
        push(new THREE.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false}).rotateY(i?0:Math.PI),
          i?white:paint,T(0,0,0));
      }
      return merge();
    },
    hotel() {
      box(8,10,6,paint,0,5,0);
      for(let i=0;i<4;i++) {
        box(7,1.1,6.1,blue,0,2+i*2.2,0);
        box(8.35,.26,7,white,0,1.4+i*2.2,0);
      }
      for(const x of [-2,0,2]) box(.24,9.8,6.2,white,x,5,0);
      box(8.5,.45,6.8,white,0,10,0);
      return merge();
    },
    yacht:()=>vessel(13,2), cruise:()=>vessel(24,4),
    wheel(animated=false) {
      for(const side of [-1,1]) {
        box(.56,11,.72,0xec334a,side*2.45,5,.5,side*.46);
        push(new THREE.TorusGeometry(7.6,.24,6,48),side===1?sun:0xf53562,T(0,9,side*.9));
      }
      if(!animated) for(let i=0;i<12;i++) {
        const a=i*TAU/12, x=7.6*Math.cos(a), y=9+7.6*Math.sin(a);
        box(7.7,.22,.28,white,x/2,(9+y)/2,0,a);
        box(1.72,1.23,2.2,BEACH_TYPES[0].colors[i%5],x,y-.5,0);
        box(1.46,.58,2.23,blue,x,y-.32,0);
        box(1.96,.25,2.45,white,x,y+.2,0);
      }
      oval(1.53,1.53,1.45,sun,0,9,0);
      return merge();
    }
  };
}
