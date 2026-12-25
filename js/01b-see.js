'use strict';
// =========================================================
// 1b. SEEING PAST THINGS: what comes very close to the lens, or stands between the camera and you, thins out softly instead of
//     being cut open by the lens or popping away. Only trees, small props and people can do this; walls never do, there the camera
//     itself keeps out (19a-lens.js). The distances depend on the view and are set once a frame by lookPast() in 19b-view.js.
//     range = [fully gone nearer than, untouched beyond, how wide the clear view towards you is: fully, at the rim]. own: your own figure, never
// =========================================================
const SEE = { on: { value: 0 }, to: { value: new THREE.Vector3(0, 0, -5) }, screen: { value: new THREE.Vector4(1, 1, 1, 1) }, tree: { value: new THREE.Vector4() }, prop: { value: new THREE.Vector4() }, solid: { value: new THREE.Vector4() }, own: { value: new THREE.Vector4() }, folk: { value: new THREE.Vector4() } };
const SEE_CODE = `uniform float seeOn; uniform vec3 seeTo; uniform vec4 seeScreen; uniform vec4 seeRange;
bool dotted(float gone) { vec2 g = floor(mod(gl_FragCoord.xy, 4.0)), h = floor(g * 0.5), l = mod(g, 2.0); return (4.0 * mod(2.0 * l.x + 3.0 * l.y, 4.0) + mod(2.0 * h.x + 3.0 * h.y, 4.0) + 0.5) / 16.0 < gone; }
bool seenPast() {
  float z = 1.0 / gl_FragCoord.w, gone = seeRange.y > seeRange.x ? 1.0 - smoothstep(seeRange.x, seeRange.y, z) : 0.0;
  if (seeOn > 0.01 && seeRange.w > 0.0) { vec3 p = vec3((gl_FragCoord.xy / seeScreen.xy * 2.0 - 1.0) * seeScreen.zw * z, -z); float u = dot(p, seeTo) / max(0.01, dot(seeTo, seeTo)); gone = max(gone, seeOn * (1.0 - smoothstep(0.78, 0.9, u)) * (1.0 - smoothstep(seeRange.z, seeRange.w, length(p - seeTo * clamp(u, 0.0, 1.0))))); }
  return gone > 0.0 && dotted(gone);
}
`;
// call from onBeforeCompile. when: a GLSL condition for materials where only some of the points may thin out
function seePast(sh, range, when = 'true') {
  Object.assign(sh.uniforms, { seeOn: SEE.on, seeTo: SEE.to, seeScreen: SEE.screen, seeRange: range });
  sh.fragmentShader = SEE_CODE + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (${when} && seenPast()) discard;`);
}
