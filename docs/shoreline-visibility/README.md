# Station awning and player visibility

At the shoreline boundary (z −10.5), the station's near awning and a slight protrusion of decorative glazing could overlap the avatar. The station's near awning parts now fade only when they intersect the player sightline and recover smoothly after leaving. The glass decoration moves a small amount into the station frontage. The movement boundary, camera controls and other roofs remain unchanged.

[Same-view comparison](roof-detail.jpg)

This local visibility correction does not promise a full orbit camera, all building occlusion, or testing every alley on physical devices. The Chromium test walks into and away from the occlusion; the former and restored states, unrelated roof, movement boundary, viewport and saved game values are checked.
