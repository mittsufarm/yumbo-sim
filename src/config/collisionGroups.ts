import { interactionGroups } from '@react-three/rapier';

export const GROUP_GROUND = 0;
export const GROUP_YUMBO_LOWER = 1;
export const GROUP_YUMBO_UPPER = 2;
export const GROUP_SOIL = 3;
export const GROUP_OBSTACLE = 4;
export const GROUP_DUMP_TRUCK = 5;

export const COLLISION_GROUPS = {
  GROUND: interactionGroups(GROUP_GROUND, [
    GROUP_YUMBO_LOWER,
    GROUP_YUMBO_UPPER,
    GROUP_SOIL,
    GROUP_OBSTACLE,
    GROUP_DUMP_TRUCK,
  ]),
  YUMBO_LOWER: interactionGroups(GROUP_YUMBO_LOWER, [
    GROUP_GROUND,
    GROUP_OBSTACLE,
    GROUP_DUMP_TRUCK,
  ]),
  YUMBO_UPPER: interactionGroups(GROUP_YUMBO_UPPER, [
    GROUP_GROUND,
    GROUP_SOIL,
    GROUP_OBSTACLE,
    GROUP_DUMP_TRUCK,
  ]),
  SOIL: interactionGroups(GROUP_SOIL, [
    GROUP_GROUND,
    GROUP_YUMBO_UPPER,
    GROUP_SOIL,
    GROUP_OBSTACLE,
    GROUP_DUMP_TRUCK,
  ]),
  OBSTACLE: interactionGroups(GROUP_OBSTACLE, [
    GROUP_GROUND,
    GROUP_YUMBO_LOWER,
    GROUP_YUMBO_UPPER,
    GROUP_SOIL,
    GROUP_OBSTACLE,
    GROUP_DUMP_TRUCK,
  ]),
  DUMP_TRUCK: interactionGroups(GROUP_DUMP_TRUCK, [
    GROUP_GROUND,
    GROUP_YUMBO_LOWER,
    GROUP_YUMBO_UPPER,
    GROUP_SOIL,
    GROUP_OBSTACLE,
  ]),
};
