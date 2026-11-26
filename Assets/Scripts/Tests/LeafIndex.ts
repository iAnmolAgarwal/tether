/**
 * LEAF index: registers one scenario per done criterion.
 */
import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { TetherCriterion1FootAnchor } from "./TetherCriterion1FootAnchor";
import { TetherCriterion2PostAnchor } from "./TetherCriterion2PostAnchor";
import { TetherCriterion3FixAndSwing } from "./TetherCriterion3FixAndSwing";
import { TetherCriterion4Measure } from "./TetherCriterion4Measure";
import { TetherCriterion5Sources } from "./TetherCriterion5Sources";
import { TetherStartOver } from "./TetherStartOver";
import { TetherEdgeBeforeSetup } from "./TetherEdgeBeforeSetup";

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    { id: "c1-foot-anchor-free-fall", typename: TetherCriterion1FootAnchor.getTypeName() },
    { id: "c2-post-anchor-clearance-short", typename: TetherCriterion2PostAnchor.getTypeName() },
    { id: "c3-fix-and-swing", typename: TetherCriterion3FixAndSwing.getTypeName() },
    { id: "c4-measure-drop", typename: TetherCriterion4Measure.getTypeName() },
    { id: "c5-sources", typename: TetherCriterion5Sources.getTypeName() },
    { id: "edge-before-setup", typename: TetherEdgeBeforeSetup.getTypeName() },
    { id: "start-over", typename: TetherStartOver.getTypeName() },
  ];
}
