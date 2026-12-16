# Onomichi bicycle: waterfront loan

Free Life adds a free loan bike on the existing waterfront, with four marked racks. Mount or park at a rack with B or the on-screen button. Use WASD or the stick to pedal and steer; release to coast, press Space or the brake button to stop. Walking remains available. A building transfer returns the bicycle safely.

The existing avatar rides it, and wheel roll, crank and pedal movement correspond to travel. The ride does not change the clock, health, cash or saved data. The story and no-WebGL fallback keep their previous navigation. There is no owned vehicle, new map, or transit timetable in this update.

`node scripts/bicycle-model.cjs` checks movement and parking. `node scripts/bicycle-entry.cjs` uses Chromium for a real ride, keyboard and multi-touch braking, parking, building transitions, and fallback navigation.

[Desktop ride](bicycle-ride-1365.jpg) · [390 px touch ride](bicycle-touch-stop-390.jpg)
