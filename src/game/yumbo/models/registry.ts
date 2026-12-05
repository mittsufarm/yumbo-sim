import type { ComponentType, RefObject } from 'react';
import type * as THREE from 'three';
import type { YumboModelId } from '../../../config/yumboModels';
import type { HydraulicCylinderHandle } from '../HydraulicCylinder';
import {
  PC01E2ArmColliders,
  PC01E2ArmVisuals,
  PC01E2BoomColliders,
  PC01E2BoomVisuals,
  PC01E2BucketColliders,
  PC01E2BucketVisuals,
  PC01E2Cylinders,
  PC01E2UndercarriageColliders,
  PC01E2UndercarriageVisuals,
  PC01E2UpperBodyColliders,
  PC01E2UpperBodyVisuals,
  updatePC01E2Linkage,
} from './KomatsuPC01E2Model';
import {
  PC05E1ArmColliders,
  PC05E1ArmVisuals,
  PC05E1BoomColliders,
  PC05E1BoomVisuals,
  PC05E1BucketColliders,
  PC05E1BucketVisuals,
  PC05E1Cylinders,
  PC05E1UndercarriageColliders,
  PC05E1UndercarriageVisuals,
  PC05E1UpperBodyColliders,
  PC05E1UpperBodyVisuals,
  updatePC05E1Linkage,
} from './KomatsuPC05E1Model';
import {
  PC10MR2ArmColliders,
  PC10MR2ArmVisuals,
  PC10MR2BoomColliders,
  PC10MR2BoomVisuals,
  PC10MR2BucketColliders,
  PC10MR2BucketVisuals,
  PC10MR2Cylinders,
  PC10MR2UndercarriageColliders,
  PC10MR2UndercarriageVisuals,
  PC10MR2UpperBodyColliders,
  PC10MR2UpperBodyVisuals,
  updatePC10MR2Linkage,
} from './KomatsuPC10MR2Model';
import {
  PC20MR5ArmColliders,
  PC20MR5ArmVisuals,
  PC20MR5BoomColliders,
  PC20MR5BoomVisuals,
  PC20MR5BucketColliders,
  PC20MR5BucketVisuals,
  PC20MR5Cylinders,
  PC20MR5UndercarriageColliders,
  PC20MR5UndercarriageVisuals,
  PC20MR5UpperBodyColliders,
  PC20MR5UpperBodyVisuals,
  updatePC20MR5Linkage,
} from './KomatsuPC20MR5Model';
import {
  PC55MR5ArmColliders,
  PC55MR5ArmVisuals,
  PC55MR5BoomColliders,
  PC55MR5BoomVisuals,
  PC55MR5BucketColliders,
  PC55MR5BucketVisuals,
  PC55MR5Cylinders,
  PC55MR5UndercarriageColliders,
  PC55MR5UndercarriageVisuals,
  PC55MR5UpperBodyColliders,
  PC55MR5UpperBodyVisuals,
  updatePC55MR5Linkage,
} from './KomatsuPC55MR5Model';
import {
  PC78UU10ArmColliders,
  PC78UU10ArmVisuals,
  PC78UU10BoomColliders,
  PC78UU10BoomVisuals,
  PC78UU10BucketColliders,
  PC78UU10BucketVisuals,
  PC78UU10Cylinders,
  PC78UU10UndercarriageColliders,
  PC78UU10UndercarriageVisuals,
  PC78UU10UpperBodyColliders,
  PC78UU10UpperBodyVisuals,
  updatePC78UU10Linkage,
} from './KomatsuPC78UU10Model';
import {
  PC200_11ArmColliders,
  PC200_11ArmVisuals,
  PC200_11BoomColliders,
  PC200_11BoomVisuals,
  PC200_11BucketColliders,
  PC200_11BucketVisuals,
  PC200_11Cylinders,
  PC200_11UndercarriageColliders,
  PC200_11UndercarriageVisuals,
  PC200_11UpperBodyColliders,
  PC200_11UpperBodyVisuals,
  updatePC200_11Linkage,
} from './KomatsuPC200_11Model';
import {
  PC350LC11ArmColliders,
  PC350LC11ArmVisuals,
  PC350LC11BoomColliders,
  PC350LC11BoomVisuals,
  PC350LC11BucketColliders,
  PC350LC11BucketVisuals,
  PC350LC11Cylinders,
  PC350LC11UndercarriageColliders,
  PC350LC11UndercarriageVisuals,
  PC350LC11UpperBodyColliders,
  PC350LC11UpperBodyVisuals,
  updatePC350LC11Linkage,
} from './KomatsuPC350LC11Model';
import {
  PC700_11ArmColliders,
  PC700_11ArmVisuals,
  PC700_11BoomColliders,
  PC700_11BoomVisuals,
  PC700_11BucketColliders,
  PC700_11BucketVisuals,
  PC700_11Cylinders,
  PC700_11UndercarriageColliders,
  PC700_11UndercarriageVisuals,
  PC700_11UpperBodyColliders,
  PC700_11UpperBodyVisuals,
  updatePC700_11Linkage,
} from './KomatsuPC700_11Model';
import {
  PC2000_11RArmColliders,
  PC2000_11RArmVisuals,
  PC2000_11RBoomColliders,
  PC2000_11RBoomVisuals,
  PC2000_11RBucketColliders,
  PC2000_11RBucketVisuals,
  PC2000_11RCylinders,
  PC2000_11RUndercarriageColliders,
  PC2000_11RUndercarriageVisuals,
  PC2000_11RUpperBodyColliders,
  PC2000_11RUpperBodyVisuals,
  updatePC2000_11RLinkage,
} from './KomatsuPC2000_11RModel';
import type { LinkageRefs, YumboModelRefs } from './types';

export interface YumboModelComponents {
  hasDualBoomCylinders?: boolean;
  UndercarriageColliders: ComponentType;
  UndercarriageVisuals: ComponentType<{
    leftTrackTex: THREE.CanvasTexture;
    rightTrackTex: THREE.CanvasTexture;
  }>;
  UpperBodyColliders: ComponentType;
  UpperBodyVisuals: ComponentType<{ refs: YumboModelRefs }>;
  BoomColliders: ComponentType;
  BoomVisuals: ComponentType<{ refs: YumboModelRefs }>;
  ArmColliders: ComponentType;
  ArmVisuals: ComponentType<{ refs: YumboModelRefs }>;
  BucketColliders: ComponentType;
  BucketVisuals: ComponentType;
  Cylinders: ComponentType<{
    boomCylRef1: RefObject<HydraulicCylinderHandle>;
    boomCylRef2?: RefObject<HydraulicCylinderHandle>;
    armCylRef: RefObject<HydraulicCylinderHandle>;
    bucketCylRef: RefObject<HydraulicCylinderHandle>;
  }>;
  updateLinkage: (
    bucketAngle: number,
    bucketPivot: readonly [number, number, number],
    linkage?: LinkageRefs
  ) => void;
}

export const YUMBO_MODEL_REGISTRY: Record<YumboModelId, YumboModelComponents> = {
  pc01e2: {
    UndercarriageColliders: PC01E2UndercarriageColliders,
    UndercarriageVisuals: PC01E2UndercarriageVisuals,
    UpperBodyColliders: PC01E2UpperBodyColliders,
    UpperBodyVisuals: PC01E2UpperBodyVisuals,
    BoomColliders: PC01E2BoomColliders,
    BoomVisuals: PC01E2BoomVisuals,
    ArmColliders: PC01E2ArmColliders,
    ArmVisuals: PC01E2ArmVisuals,
    BucketColliders: PC01E2BucketColliders,
    BucketVisuals: PC01E2BucketVisuals,
    Cylinders: PC01E2Cylinders,
    updateLinkage: updatePC01E2Linkage,
  },
  pc05e1: {
    UndercarriageColliders: PC05E1UndercarriageColliders,
    UndercarriageVisuals: PC05E1UndercarriageVisuals,
    UpperBodyColliders: PC05E1UpperBodyColliders,
    UpperBodyVisuals: PC05E1UpperBodyVisuals,
    BoomColliders: PC05E1BoomColliders,
    BoomVisuals: PC05E1BoomVisuals,
    ArmColliders: PC05E1ArmColliders,
    ArmVisuals: PC05E1ArmVisuals,
    BucketColliders: PC05E1BucketColliders,
    BucketVisuals: PC05E1BucketVisuals,
    Cylinders: PC05E1Cylinders,
    updateLinkage: updatePC05E1Linkage,
  },
  pc10mr2: {
    UndercarriageColliders: PC10MR2UndercarriageColliders,
    UndercarriageVisuals: PC10MR2UndercarriageVisuals,
    UpperBodyColliders: PC10MR2UpperBodyColliders,
    UpperBodyVisuals: PC10MR2UpperBodyVisuals,
    BoomColliders: PC10MR2BoomColliders,
    BoomVisuals: PC10MR2BoomVisuals,
    ArmColliders: PC10MR2ArmColliders,
    ArmVisuals: PC10MR2ArmVisuals,
    BucketColliders: PC10MR2BucketColliders,
    BucketVisuals: PC10MR2BucketVisuals,
    Cylinders: PC10MR2Cylinders,
    updateLinkage: updatePC10MR2Linkage,
  },
  pc20mr5: {
    UndercarriageColliders: PC20MR5UndercarriageColliders,
    UndercarriageVisuals: PC20MR5UndercarriageVisuals,
    UpperBodyColliders: PC20MR5UpperBodyColliders,
    UpperBodyVisuals: PC20MR5UpperBodyVisuals,
    BoomColliders: PC20MR5BoomColliders,
    BoomVisuals: PC20MR5BoomVisuals,
    ArmColliders: PC20MR5ArmColliders,
    ArmVisuals: PC20MR5ArmVisuals,
    BucketColliders: PC20MR5BucketColliders,
    BucketVisuals: PC20MR5BucketVisuals,
    Cylinders: PC20MR5Cylinders,
    updateLinkage: updatePC20MR5Linkage,
  },
  pc55mr5: {
    UndercarriageColliders: PC55MR5UndercarriageColliders,
    UndercarriageVisuals: PC55MR5UndercarriageVisuals,
    UpperBodyColliders: PC55MR5UpperBodyColliders,
    UpperBodyVisuals: PC55MR5UpperBodyVisuals,
    BoomColliders: PC55MR5BoomColliders,
    BoomVisuals: PC55MR5BoomVisuals,
    ArmColliders: PC55MR5ArmColliders,
    ArmVisuals: PC55MR5ArmVisuals,
    BucketColliders: PC55MR5BucketColliders,
    BucketVisuals: PC55MR5BucketVisuals,
    Cylinders: PC55MR5Cylinders,
    updateLinkage: updatePC55MR5Linkage,
  },
  pc78uu10: {
    UndercarriageColliders: PC78UU10UndercarriageColliders,
    UndercarriageVisuals: PC78UU10UndercarriageVisuals,
    UpperBodyColliders: PC78UU10UpperBodyColliders,
    UpperBodyVisuals: PC78UU10UpperBodyVisuals,
    BoomColliders: PC78UU10BoomColliders,
    BoomVisuals: PC78UU10BoomVisuals,
    ArmColliders: PC78UU10ArmColliders,
    ArmVisuals: PC78UU10ArmVisuals,
    BucketColliders: PC78UU10BucketColliders,
    BucketVisuals: PC78UU10BucketVisuals,
    Cylinders: PC78UU10Cylinders,
    updateLinkage: updatePC78UU10Linkage,
  },
  pc200_11: {
    hasDualBoomCylinders: true,
    UndercarriageColliders: PC200_11UndercarriageColliders,
    UndercarriageVisuals: PC200_11UndercarriageVisuals,
    UpperBodyColliders: PC200_11UpperBodyColliders,
    UpperBodyVisuals: PC200_11UpperBodyVisuals,
    BoomColliders: PC200_11BoomColliders,
    BoomVisuals: PC200_11BoomVisuals,
    ArmColliders: PC200_11ArmColliders,
    ArmVisuals: PC200_11ArmVisuals,
    BucketColliders: PC200_11BucketColliders,
    BucketVisuals: PC200_11BucketVisuals,
    Cylinders: PC200_11Cylinders,
    updateLinkage: updatePC200_11Linkage,
  },
  pc350lc11: {
    hasDualBoomCylinders: true,
    UndercarriageColliders: PC350LC11UndercarriageColliders,
    UndercarriageVisuals: PC350LC11UndercarriageVisuals,
    UpperBodyColliders: PC350LC11UpperBodyColliders,
    UpperBodyVisuals: PC350LC11UpperBodyVisuals,
    BoomColliders: PC350LC11BoomColliders,
    BoomVisuals: PC350LC11BoomVisuals,
    ArmColliders: PC350LC11ArmColliders,
    ArmVisuals: PC350LC11ArmVisuals,
    BucketColliders: PC350LC11BucketColliders,
    BucketVisuals: PC350LC11BucketVisuals,
    Cylinders: PC350LC11Cylinders,
    updateLinkage: updatePC350LC11Linkage,
  },
  pc700_11: {
    hasDualBoomCylinders: true,
    UndercarriageColliders: PC700_11UndercarriageColliders,
    UndercarriageVisuals: PC700_11UndercarriageVisuals,
    UpperBodyColliders: PC700_11UpperBodyColliders,
    UpperBodyVisuals: PC700_11UpperBodyVisuals,
    BoomColliders: PC700_11BoomColliders,
    BoomVisuals: PC700_11BoomVisuals,
    ArmColliders: PC700_11ArmColliders,
    ArmVisuals: PC700_11ArmVisuals,
    BucketColliders: PC700_11BucketColliders,
    BucketVisuals: PC700_11BucketVisuals,
    Cylinders: PC700_11Cylinders,
    updateLinkage: updatePC700_11Linkage,
  },
  pc2000_11r: {
    hasDualBoomCylinders: true,
    UndercarriageColliders: PC2000_11RUndercarriageColliders,
    UndercarriageVisuals: PC2000_11RUndercarriageVisuals,
    UpperBodyColliders: PC2000_11RUpperBodyColliders,
    UpperBodyVisuals: PC2000_11RUpperBodyVisuals,
    BoomColliders: PC2000_11RBoomColliders,
    BoomVisuals: PC2000_11RBoomVisuals,
    ArmColliders: PC2000_11RArmColliders,
    ArmVisuals: PC2000_11RArmVisuals,
    BucketColliders: PC2000_11RBucketColliders,
    BucketVisuals: PC2000_11RBucketVisuals,
    Cylinders: PC2000_11RCylinders,
    updateLinkage: updatePC2000_11RLinkage,
  },
};
