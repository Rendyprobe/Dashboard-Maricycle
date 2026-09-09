"""Report web-export-relevant statistics without modifying the Blender source."""

from collections import Counter
import os
import bpy

objects = list(bpy.data.objects)
meshes = [obj for obj in objects if obj.type == "MESH"]
type_counts = Counter(obj.type for obj in objects)
vertices = sum(len(obj.data.vertices) for obj in meshes)
polygons = sum(len(obj.data.polygons) for obj in meshes)
triangles = 0
for obj in meshes:
    obj.data.calc_loop_triangles()
    triangles += len(obj.data.loop_triangles)

print(
    "MARICYCLE_AUDIT "
    f"blend_bytes={os.path.getsize(bpy.data.filepath)} "
    f"objects={len(objects)} types={dict(type_counts)} "
    f"meshes={len(meshes)} vertices={vertices} polygons={polygons} triangles={triangles} "
    f"materials={len(bpy.data.materials)} images={len(bpy.data.images)} "
    f"actions={len(bpy.data.actions)} armatures={len(bpy.data.armatures)}"
)

for obj in sorted(meshes, key=lambda item: len(item.data.polygons), reverse=True)[:20]:
    obj.data.calc_loop_triangles()
    print(
        "MARICYCLE_MESH "
        f"name={obj.name!r} vertices={len(obj.data.vertices)} "
        f"polygons={len(obj.data.polygons)} triangles={len(obj.data.loop_triangles)} "
        f"materials={len(obj.data.materials)} hidden={obj.hide_render}"
    )

for image in sorted(bpy.data.images, key=lambda item: int(item.size[0]) * int(item.size[1]), reverse=True):
    packed_bytes = sum(item.packed_file.size for item in image.packed_files) if image.packed_files else 0
    filepath = bpy.path.abspath(image.filepath) if image.filepath else ""
    source_bytes = os.path.getsize(filepath) if filepath and os.path.isfile(filepath) else 0
    print(
        "MARICYCLE_IMAGE "
        f"name={image.name!r} size={tuple(image.size)} source={image.source} "
        f"packed_bytes={packed_bytes} source_bytes={source_bytes} filepath={filepath!r}"
    )

for library in bpy.data.libraries:
    print(f"MARICYCLE_LIBRARY name={library.name!r} filepath={library.filepath!r}")

for obj in (item for item in objects if item.type == "CURVE"):
    dims = tuple(round(float(value), 3) for value in obj.dimensions)
    location = tuple(round(float(value), 3) for value in obj.location)
    print(f"MARICYCLE_CURVE name={obj.name!r} location={location} dimensions={dims} hidden={obj.hide_render}")

for collection in bpy.data.collections:
    direct_objects = list(collection.objects)
    type_summary = Counter(obj.type for obj in direct_objects)
    print(f"MARICYCLE_COLLECTION name={collection.name!r} objects={len(direct_objects)} types={dict(type_summary)}")
