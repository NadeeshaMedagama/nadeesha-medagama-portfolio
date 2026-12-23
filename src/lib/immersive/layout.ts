/**
 * Where everything stands in the 3D world, and where the camera stands for
 * each beat of the story. Plain numbers, no Three.js, so the page components
 * can import the beat ids without pulling the 3D code into their bundle.
 *
 * The world runs from the logo at the origin down a glowing path along -Z,
 * one scene per chapter, to the portal at the end. Positions are computed from
 * how many roles and featured projects there are, so adding one in
 * src/content moves the later scenes along instead of overlapping them.
 *
 * Units are roughly metres. Y is up; the floor is at FLOOR_Y.
 */

export type Vec3 = [number, number, number];

export const FLOOR_Y = -4.2;

/** Beat ids. The page marks elements with these in data-beat. */
export const BEAT = {
  heroStart: "hero-start",
  heroEnd: "hero-end",
  about: "about",
  experience: (index: number) => `experience-${index}`,
  project: (index: number) => `project-${index}`,
  projectsMore: "projects-more",
  skills: "skills",
  research: "research",
  education: "education",
  writing: "writing",
  contact: "contact",
} as const;

/** A camera position for one beat. */
export interface Pose {
  /** Camera position. */
  cam: Vec3;
  /** The point the camera looks at. */
  look: Vec3;
  /** Extra points the camera passes through on its way here, to fly around objects. */
  via?: Vec3[];
  /**
   * Where the subject sits across the screen, as a fraction of its width from
   * the centre: 0.25 puts it halfway between the centre and the right edge,
   * leaving the left for text. Reduced automatically on narrow screens.
   */
  shift: number;
  /** Vertical field of view in degrees. */
  fov: number;
  /** Where the warm key light hangs, so the scene in view is always lit. */
  focus: Vec3;
  /**
   * Portrait screens only (phones), where text covers the middle: how far up
   * the subject sits, in screen heights from the centre (0.3 puts it near the
   * top), and how much further back the camera stands (1 is no change).
   */
  portrait?: { lift: number; dolly: number };
}

export interface Exhibit {
  position: Vec3;
  /** Rotation around Y, turning the display towards its camera position. */
  rotationY: number;
}

export interface WorldLayout {
  logo: Vec3;
  workspace: Vec3;
  experience: Vec3[];
  exhibits: Exhibit[];
  wall: Vec3;
  network: Vec3;
  lab: Vec3;
  portal: Vec3;
  portalRadius: number;
  /** Control points of the main light path, from the logo to the portal. */
  path: Vec3[];
  poses: Record<string, Pose>;
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export function createWorldLayout({
  experienceCount,
  featuredCount,
}: {
  experienceCount: number;
  featuredCount: number;
}): WorldLayout {
  const logo: Vec3 = [0, 0.6, 0];
  const workspace: Vec3 = [-7, FLOOR_Y, -30];

  const experience: Vec3[] = Array.from({ length: experienceCount }, (_, i) => [
    i % 2 === 0 ? 4.5 : -4,
    FLOOR_Y,
    -52 - 14 * i,
  ]);
  const afterExperience = (experience.at(-1)?.[2] ?? -44) - 22;

  const exhibits: Exhibit[] = Array.from({ length: featuredCount }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    return {
      position: [7 * side, -1.1, afterExperience - 16 * i],
      rotationY: Math.atan2(-side * 6.8, 8.8),
    };
  });
  const lastExhibitZ = exhibits.at(-1)?.position[2] ?? afterExperience;
  const wall: Vec3 = [0, 0.6, lastExhibitZ - 14];
  const network: Vec3 = [0, 2, wall[2] - 26];
  const lab: Vec3 = [-8, -1, network[2] - 26];
  const portal: Vec3 = [0, 2.4, lab[2] - 46];
  const portalRadius = 6;

  // The path: down from the bottom of the logo's ring, past every scene, into the portal.
  const y = FLOOR_Y + 0.12;
  const path: Vec3[] = [
    [0, logo[1] - 3.25, 0.15],
    [0, y, -7],
    [-1.6, y, -17],
    [-3.2, y, workspace[2]],
    [0, y, workspace[2] - 11],
  ];
  experience.forEach((node, i) => {
    path.push([node[0], y, node[2]]);
    const next = experience[i + 1];
    if (next) path.push([0, y, (node[2] + next[2]) / 2]);
  });
  path.push([0, y, afterExperience + 10]);
  exhibits.forEach(({ position }) => path.push([position[0] * 0.45, y, position[2] + 2]));
  path.push([0, y, wall[2] + 6], [0, y, network[2] + 8], [0, y, network[2] - 6]);
  path.push([lab[0] + 3.6, y, lab[2] + 2], [-3, y, lab[2] - 14]);
  path.push(
    [0, y, portal[2] + 14],
    [0, y, portal[2] + 3],
    [0, portal[1] - portalRadius, portal[2]],
  );

  const poses: Record<string, Pose> = {
    [BEAT.heroStart]: {
      cam: [0, 0.5, 15],
      look: [0, 0.35, 0],
      shift: 0.24,
      fov: 38,
      focus: [1.5, 2.5, 5],
      // On a phone the logo stands above the name, small, not behind the text.
      portrait: { lift: 0.3, dolly: 1.85 },
    },
    [BEAT.heroEnd]: {
      // A fly-by: round the left of the logo, then turn to look down the path.
      via: [
        [-3.6, 1.1, 8.5],
        [-6.2, 1.5, 2.5],
      ],
      cam: [-5, 1.4, -4],
      look: [-1.2, -2.6, -26],
      shift: 0.16,
      fov: 46,
      focus: [-3, -1, -16],
    },
    [BEAT.about]: {
      cam: add(workspace, [6.2, 4.1, 8.6]),
      look: add(workspace, [0.2, 2.2, -0.4]),
      shift: 0.24,
      fov: 42,
      focus: add(workspace, [1.8, 4.2, 3]),
    },
    [BEAT.projectsMore]: {
      cam: [0, 2.4, wall[2] + 19],
      look: [0, 0.9, wall[2]],
      shift: 0,
      fov: 46,
      focus: [0, 3, wall[2] + 5],
    },
    [BEAT.skills]: {
      cam: add(network, [-5, 1, 19]),
      look: network,
      shift: 0.3,
      fov: 42,
      focus: add(network, [0, 1, 4]),
      // On a phone the cards fill the screen: the network sits lower and smaller, behind them.
      portrait: { lift: -0.16, dolly: 1.5 },
    },
    [BEAT.research]: {
      cam: add(lab, [6.5, 2.3, 10.5]),
      look: add(lab, [0, 0.7, 0]),
      shift: 0.24,
      fov: 42,
      focus: add(lab, [1.5, 3, 3.5]),
    },
    [BEAT.education]: {
      // Up high, looking back over the whole path travelled so far.
      cam: [15, 20, network[2] - 14],
      look: [0, FLOOR_Y, (workspace[2] + wall[2]) / 2],
      shift: 0.1,
      fov: 50,
      focus: [0, 4, wall[2]],
    },
    [BEAT.writing]: {
      cam: [9, 6.5, portal[2] + 36],
      look: [0, 2, portal[2]],
      shift: 0.22,
      fov: 46,
      focus: [0, 3, portal[2] + 12],
    },
    [BEAT.contact]: {
      cam: [0, 1.6, portal[2] + 17.5],
      look: [0, 2.1, portal[2]],
      shift: 0,
      fov: 46,
      focus: [0, 2.5, portal[2] + 5],
      portrait: { lift: 0.06, dolly: 1.3 },
    },
  };

  experience.forEach((node, i) => {
    const side = node[0] > 0 ? 1 : -1;
    poses[BEAT.experience(i)] = {
      cam: add(node, [-side * 4.8, 3.7, 8.8]),
      look: add(node, [0, 2.3, 0]),
      shift: 0.22,
      fov: 42,
      focus: add(node, [0, 3.4, 1.6]),
    };
  });

  exhibits.forEach(({ position }, i) => {
    const side = position[0] > 0 ? 1 : -1;
    poses[BEAT.project(i)] = {
      cam: add(position, [-side * 6.8, 0.9, 8.8]),
      look: add(position, [0, -0.1, 0]),
      shift: 0.26,
      fov: 40,
      focus: add(position, [-side * 1.5, 1.2, 3]),
    };
  });

  return {
    logo,
    workspace,
    experience,
    exhibits,
    wall,
    network,
    lab,
    portal,
    portalRadius,
    path,
    poses,
  };
}
