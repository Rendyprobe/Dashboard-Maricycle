"""Print mesh bounds to help validate the web export without modifying the source."""

import bpy

for obj in sorted(
    (item for item in bpy.context.scene.objects if item.type == "MESH"),
    key=lambda item: (item.location.z, item.name),
):
    dims = tuple(round(float(value), 3) for value in obj.dimensions)
    location = tuple(round(float(value), 3) for value in obj.location)
    print(f"MARICYCLE_OBJECT name={obj.name!r} location={location} dimensions={dims} parent={getattr(obj.parent, 'name', None)!r}")
