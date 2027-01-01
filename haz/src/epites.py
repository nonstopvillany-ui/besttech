# Egyetlen, internet nélkül is futó index.html készítése: python3 epites.py
import pathlib,re
s=pathlib.Path(__file__).parent; b=lambda f:(s/f).read_text(encoding='utf-8')
l=b('konyvtar/three-csomag.min.js'); v=l.rindex('export{'); l=l[:v]+l[l.index('};',v)+2:]
N=dict(Scene='Is',PerspectiveCamera='Ee',Mesh='fe',Group='bn',LineSegments='qi',Sprite='Ls',MeshLambertMaterial='sn',LineBasicMaterial='Xi',SpriteMaterial='Gi',BufferGeometry='De',HemisphereLight='Js',DirectionalLight='Ks',Vector3='P',Color='Bt',CanvasTexture='Us',WebGLRenderer='ho',OrbitControls='po',Float32='ue',Plane='Xe')
j='const T3=(()=>{'+l+'\nreturn{'+','.join(f'{k}:{w}' for k,w in N.items())+'}})();\n(()=>{"use strict";\n'+'\n'.join(b(f) for f in ['adatok.js','epit.js','mintak.js','belso.js','app.js'])+'\n})();'
j=re.sub(r'</script','<\\/script',j,flags=re.I)
k=b('sablon.html').replace('/*CSS*/',b('../../eloszoba/src/style.css')+b('haz.css')).replace('/*JS*/',j)
(s.parent/'index.html').write_text(k,encoding='utf-8'); print('index.html',round(len(k)/1048576,2),'MB')
