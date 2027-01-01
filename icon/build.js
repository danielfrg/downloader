/**
 * Deterministic Baku (Blender 5.3 Cycles GPU) icon studio for `downloader`.
 * Klein Ultramarine (#1D38BF) tactile matte ceramic arrow + tray.
 * Outputs:
 *   - out/icon-1024.png            (full composite still)
 *   - out/layers/base.png          (warm bone ceramic floor)
 *   - out/layers/tray.png          (transparent tray layer for squish physics)
 *   - out/layers/arrow.png         (transparent arrow layer for plunge & squish physics)
 */

import { Vector } from "mathutils";

const outDir = params?.out_dir;
if (!outDir) throw new Error('Pass --params \'{"out_dir":"/abs/path"}\'');

const PALETTE = {
  main: "#1D38BF",
  deep: "#122382",
  light: "#7B92F5",
  tile: "#061128",
  ink: "#161B30",
};

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function hexToLinearRGBA(hex, alpha = 1.0) {
  const clean = hex.replace(/^#/, "");
  return [
    srgbToLinear(parseInt(clean.slice(0, 2), 16) / 255),
    srgbToLinear(parseInt(clean.slice(2, 4), 16) / 255),
    srgbToLinear(parseInt(clean.slice(4, 6), 16) / 255),
    alpha,
  ];
}
function aim(ob, target) {
  const dir = Vector(target).sub(ob.location);
  ob.rotation_euler = dir.to_track_quat("-Z", "Y").to_euler();
}
function addArea(name, loc, target, energy, color, size) {
  const d = D.lights.new(`${name}Data`, "AREA");
  d.energy = energy;
  d.color = color;
  d.shape = "RECTANGLE";
  d.size = size;
  d.size_y = size;
  const ob = D.objects.new(name, d);
  ob.location = loc;
  aim(ob, target);
  C.scene.collection.objects.link(ob);
}
function makeClay(name, hex, roughness = 0.78, subsurface = 0.1) {
  const m = D.materials.new({ name });
  m.use_nodes = true;
  const bsdf = m.node_tree.nodes.get("Principled BSDF");
  bsdf.inputs.get("Base Color").default_value = hexToLinearRGBA(hex);
  bsdf.inputs.get("Roughness").default_value = roughness;
  bsdf.inputs.get("Metallic").default_value = 0.0;
  const c = bsdf.inputs.get("Coat Weight");
  if (c) c.default_value = 0.0;
  const ss = bsdf.inputs.get("Subsurface Weight");
  if (ss) ss.default_value = subsurface;
  return m;
}
function addBox(name, { loc, scale, bevel, mat }) {
  bpy.ops.mesh.primitive_cube_add({ size: 1.0, location: loc });
  const ob = C.active_object;
  ob.name = name;
  ob.scale = scale;
  bpy.ops.object.transform_apply({ location: false, rotation: false, scale: true });
  const b = ob.modifiers.new("Bevel", "BEVEL");
  b.width = bevel;
  b.segments = 6;
  b.limit_method = "ANGLE";
  ob.data.shade_smooth();
  ob.data.materials.append(mat);
  return ob;
}
async function addCleanArrow(name, { loc, scale = 0.96, thickness = 0.19, bevel = 0.055, mat }) {
  const s = scale;
  const hz = (thickness * s) / 2;
  const pts = [
    [-0.17, 0.52],
    [-0.17, 0.04],
    [-0.45, 0.04],
    [0.0, -0.46],
    [0.45, 0.04],
    [0.17, 0.04],
    [0.17, 0.52],
  ];
  const n = pts.length;
  const positions = new Float32Array(n * 2 * 3);
  for (let i = 0; i < n; i++) {
    positions[i * 3] = pts[i][0] * s;
    positions[i * 3 + 1] = pts[i][1] * s;
    positions[i * 3 + 2] = hz;
    positions[(n + i) * 3] = pts[i][0] * s;
    positions[(n + i) * 3 + 1] = pts[i][1] * s;
    positions[(n + i) * 3 + 2] = -hz;
  }
  const fv = [
    0, 1, 5, 6,
    1, 2, 3, 4, 5,
    n + 6, n + 5, n + 1, n + 0,
    n + 5, n + 4, n + 3, n + 2, n + 1,
  ];
  const fs = [4, 5, 4, 5];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    fv.push(i, n + i, n + j, j);
    fs.push(4);
  }
  const mesh = D.meshes.new(`${name}Mesh`);
  const ob = D.objects.new(name, mesh);
  ob.location = loc;
  C.scene.collection.objects.link(ob);
  await bulk.mesh_upload({
    object: ob.name,
    positions,
    face_vertices: new Int32Array(fv),
    face_sizes: new Int32Array(fs),
  });
  const b = ob.modifiers.new("Bevel", "BEVEL");
  b.width = bevel * s;
  b.segments = 5;
  b.limit_method = "ANGLE";
  ob.data.shade_smooth();
  ob.data.materials.append(mat);
  return ob;
}

async function setup({ size, samples, transparent }) {
  await ba.session.reset({ width: size, height: size, fps: 24 });
  const sc = C.scene;
  sc.render.engine = "CYCLES";
  sc.cycles.device = "GPU";
  sc.cycles.samples = samples;
  sc.cycles.use_denoising = true;
  sc.cycles.max_bounces = 6;
  sc.render.resolution_x = size;
  sc.render.resolution_y = size;
  sc.render.resolution_percentage = 100;
  sc.render.film_transparent = transparent;
  sc.view_settings.view_transform = "AgX";
  sc.view_settings.look = "AgX - Base Contrast";
  sc.view_settings.exposure = 0.05;

  const world = D.worlds.new("W");
  world.use_nodes = true;
  const bg = world.node_tree.nodes.get("Background");
  bg.inputs.get("Color").default_value = hexToLinearRGBA("#DCE6FF");
  bg.inputs.get("Strength").default_value = 0.44;
  sc.world = world;

  addArea("SoftKey", [-1.8, 1.8, 3.8], [0, 0, 0.1], 330, [0.99, 0.99, 1.0], 2.8);
  addArea("SoftFill", [2.4, -1.6, 2.4], [0, 0, 0.1], 105, [0.86, 0.93, 1.0], 3.0);

  const cd = D.cameras.new("CamData");
  cd.lens = 68;
  cd.sensor_width = 36;
  const cam = D.objects.new("Cam", cd);
  cam.location = [0.0, -0.65, 3.45];
  aim(cam, [0, 0, 0.14]);
  sc.collection.objects.link(cam);
  sc.camera = cam;

  return {
    main: makeClay("Main", PALETTE.main, 0.78, 0.12),
    light: makeClay("Light", PALETTE.light, 0.76, 0.1),
    paper: makeClay("Paper", "#F5F4F0", 0.8, 0.04),
    ink: makeClay("Ink", PALETTE.ink, 0.74, 0.02),
    floor: makeClay("Floor", PALETTE.tile, 0.92, 0.0),
  };
}

// 1. Full 1024x1024 composite still (Twilight Steel tile + matching Klein Ultramarine arrow & base bar)
{
  const m = await setup({ size: 1024, samples: 48, transparent: false });
  bpy.ops.mesh.primitive_plane_add({ size: 8.0, location: [0, 0, 0] });
  C.active_object.data.materials.append(m.floor);
  await addCleanArrow("Arrow", { loc: [0, 0.14, 0.22], mat: m.main });
  addBox("Tray", { loc: [0, -0.46, 0.12], scale: [0.96, 0.18, 0.16], bevel: 0.075, mat: m.main });
  C.view_layer.update();
  await ba.render.frame({ path: `${outDir}/icon-1024.png`, device: "GPU" });
}

// 2. Separate 400x400 transparent layers for real-time physics logo
// Layer 1: Klein Ultramarine matte ceramic tray (transparent, matches arrow in both light & dark)
{
  const m = await setup({ size: 400, samples: 36, transparent: true });
  addBox("Tray", { loc: [0, -0.46, 0.12], scale: [0.96, 0.18, 0.16], bevel: 0.075, mat: m.main });
  C.view_layer.update();
  await ba.render.frame({ path: `${outDir}/layers/tray.png`, device: "GPU" });
}
// Layer 2: Klein Ultramarine matte ceramic arrow (transparent, plunges & squishes!)
{
  const m = await setup({ size: 400, samples: 36, transparent: true });
  await addCleanArrow("Arrow", { loc: [0, 0.14, 0.22], mat: m.main });
  C.view_layer.update();
  await ba.render.frame({ path: `${outDir}/layers/arrow.png`, device: "GPU" });
}

return { ok: true };
