// What moves in the air over the table, for every shader that wants to know: the clock,
// the evening, the wind and where the trains are. There is one table per page.
import * as T from 'three';

// Cars that shaders can react to
export const most = 24;
export const time: T.IUniform<number> = { value: 0 },
  night: T.IUniform<number> = { value: 0 },
  // From 0, when the scenery stands still, to 1
  wind: T.IUniform<number> = { value: 1 },
  // x, z, how fast from 0 to 1, and the height above the table
  trains: T.IUniform<T.Vector4[]> = { value: Array.from({ length: most }, () => new T.Vector4(1e5, 1e5, 0, 0)) };
