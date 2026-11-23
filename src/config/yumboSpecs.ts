export interface JointSpec {
  min: number;
  max: number;
  init: number;
  maxSpeed: number; // rad/s
  damping: number;
}

export const YUMBO_PIVOTS = {
  UPPER_BODY_PIVOT: [0, 0.94, 0] as const,
  BOOM_PIVOT: [-0.1, 0.55, 0.85] as const,
  ARM_PIVOT: [0, 0.3, 4.35] as const,
  BUCKET_PIVOT: [0, -2.5, 0] as const,
  BUCKET_TIP_LOCAL: [0, -0.82, -0.56] as const,
  BUCKET_CENTER_LOCAL: [0, -0.48, -0.04] as const,
  CABIN_EYE_LOCAL: [0.58, 1.48, 0.25] as const,
};

export const YUMBO_JOINTS: {
  swing: { init: number; maxSpeed: number; damping: number };
  boom: JointSpec;
  arm: JointSpec;
  bucket: JointSpec;
} = {
  swing: {
    init: 0,
    maxSpeed: 0.96, // ~55 deg/s
    damping: 5.5,
  },
  boom: {
    min: -0.87, // -50 deg (UP)
    max: 0.62, // +35.5 deg (DOWN)
    init: -0.35,
    maxSpeed: 0.66, // ~38 deg/s
    damping: 7.0,
  },
  arm: {
    min: -1.05, // -60 deg (EXTENDED)
    max: 1.15, // +66 deg (CURLED IN)
    init: 0.25,
    maxSpeed: 0.84, // ~48 deg/s
    damping: 7.5,
  },
  bucket: {
    min: -1.35, // -77 deg (DUMP)
    max: 1.45, // +83 deg (DIG / CURL)
    init: 0.35,
    maxSpeed: 1.31, // ~75 deg/s
    damping: 10.0,
  },
};

export const YUMBO_DRIVE = {
  maxLinearSpeed: 2.4, // m/s
  maxYawRate: 1.15, // rad/s
  trackWidth: 2.1,
  boomDownMultiplier: 1.15,
  boomUpMultiplier: 0.9,
  multiAxisFlowFactor: 0.85,
};
