"""Export the supplied MARICYCLE Blender scene to a web-ready GLB.

Run through Blender:
blender -b input.blend --python tools/export_blend_to_glb.py -- output.glb
"""

import os
import sys
import bpy


def output_path():
    args = sys.argv
    if "--" not in args or len(args) <= args.index("--") + 1:
        raise RuntimeError("Output GLB path is required after --")
    return os.path.abspath(args[args.index("--") + 1])


target = output_path()
os.makedirs(os.path.dirname(target), exist_ok=True)

# Remove editor-only scene objects. All changes happen in Blender's in-memory
# copy; the source .blend is never saved.
for obj in list(bpy.data.objects):
    if obj.type in {"CAMERA", "LIGHT", "SPEAKER", "LIGHT_PROBE"}:
        bpy.data.objects.remove(obj, do_unlink=True)

# Exclude the detailed ocean/seabed and scattered demo trash. These presentation
# assets dominate the source file but are not part of the controllable unit.
environment_collection_prefixes = ("Permukaan Laut", "SAMPAH_")
environment_objects = set()
for collection in bpy.data.collections:
    if collection.name.startswith(environment_collection_prefixes):
        environment_objects.update(collection.all_objects)
for obj in environment_objects:
    if obj.name in bpy.data.objects:
        print(f"MARICYCLE_ENVIRONMENT_REMOVED name={obj.name} collection_asset=true")
        bpy.data.objects.remove(obj, do_unlink=True)

mesh_objects = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
vertices = sum(len(obj.data.vertices) for obj in mesh_objects)
triangles = sum(len(obj.data.loop_triangles) for obj in mesh_objects)
for obj in sorted(mesh_objects, key=lambda item: max(item.dimensions), reverse=True)[:8]:
    print(f"MARICYCLE_LARGE_OBJECT name={obj.name} dimensions={tuple(round(v, 3) for v in obj.dimensions)}")

# Remove any remaining oversized staging/floor geometry that would distort web
# camera framing. Keep machine geometry inside its known 20 m envelope.
for obj in list(mesh_objects):
    dims = sorted(abs(value) for value in obj.dimensions)
    is_sample_debris = obj.name.startswith(("Trashbag", "Gatorade bottle"))
    if dims[2] > 30 or (dims[0] < 0.08 and dims[2] > 18) or is_sample_debris:
        print(f"MARICYCLE_ENVIRONMENT_REMOVED name={obj.name} dimensions={tuple(round(v, 3) for v in obj.dimensions)}")
        bpy.data.objects.remove(obj, do_unlink=True)

mesh_objects = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]

# glTF is mesh-based. Convert visible curve/pipe objects so updated piping is
# retained rather than silently skipped by the exporter.
for obj in list(bpy.context.scene.objects):
    if obj.type != "CURVE" or obj.hide_render or obj.name not in bpy.context.view_layer.objects:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    obj.hide_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    print(f"MARICYCLE_CURVE_CONVERTED name={obj.name}")

mesh_objects = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]

# Downscale only images used by visible machine materials. The model occupies a
# compact dashboard viewport, where 1024 px textures retain sufficient detail.
used_images = set()
for obj in mesh_objects:
    if obj.hide_render:
        continue
    for material in obj.data.materials:
        if not material or not material.node_tree:
            continue
        for node in material.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image:
                used_images.add(node.image)
for image in used_images:
    width, height = image.size
    longest = max(width, height)
    if longest > 1024:
        scale = 1024 / longest
        image.scale(max(1, round(width * scale)), max(1, round(height * scale)))
        print(f"MARICYCLE_TEXTURE_SCALED name={image.name} size={tuple(image.size)}")

vertices = sum(len(obj.data.vertices) for obj in mesh_objects if not obj.hide_render)
triangles = 0
for obj in mesh_objects:
    if not obj.hide_render:
        obj.data.calc_loop_triangles()
        triangles += len(obj.data.loop_triangles)

# Older Blender files may contain UV Map nodes pointing to a removed layer
# (the supplied scene references a legacy layer called "Mapping"). An empty
# UV name tells the exporter to use the active layer and avoids mutating the
# source .blend file on disk.
node_trees = [material.node_tree for material in bpy.data.materials if material.node_tree]
node_trees.extend(list(bpy.data.node_groups))
for node_tree in node_trees:
    for node in node_tree.nodes:
        if hasattr(node, "uv_map") and node.uv_map:
            print(f"MARICYCLE_UV_REPAIR node={node.name} old={node.uv_map}")
            node.uv_map = ""
        if hasattr(node, "attribute_name") and node.attribute_name == "Mapping":
            print(f"MARICYCLE_ATTRIBUTE_REPAIR node={node.name} old=Mapping")
            node.attribute_name = ""

print(
    "MARICYCLE_SCENE_STATS "
    f"objects={len(bpy.context.scene.objects)} "
    f"meshes={len(mesh_objects)} vertices={vertices} triangles={triangles} "
    f"materials={len(bpy.data.materials)} actions={len(bpy.data.actions)}"
)

bpy.ops.object.select_all(action="DESELECT")
for obj in bpy.context.view_layer.objects:
    if obj.type in {"MESH", "ARMATURE", "EMPTY"} and not obj.hide_render:
        obj.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=target,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=False,
    export_animations=True,
    export_frame_range=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
    export_jpeg_quality=70,
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_cameras=False,
    export_lights=False,
    export_extras=True,
)

print(f"MARICYCLE_GLB_EXPORTED path={target} bytes={os.path.getsize(target)}")
