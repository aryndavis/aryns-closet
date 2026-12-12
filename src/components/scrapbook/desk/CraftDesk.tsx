import { Icon } from '../Icon'
import { Scissors } from './Scissors'
import { LipGloss } from './LipGloss'
import { PlatformHeel } from './PlatformHeel'
import { MiniScrapbook } from './MiniScrapbook'
import { GlueStick } from './GlueStick'
import { Paperclip } from './Paperclip'
import { Stapler } from './Stapler'

/** Craft supplies scattered on the desk margins beside the scrapbook, on wider screens. */
export function CraftDesk() {
  return (
    <div className="craft-desk" aria-hidden="true">
      <GlueStick className="desk-glue" />
      <Paperclip className="desk-paperclip" />
      <Stapler className="desk-stapler" />
      <Scissors className="desk-scissors" />
      <LipGloss className="desk-gloss" />
      <PlatformHeel className="desk-heel" />
      <MiniScrapbook className="desk-scrapbook" />
      <Icon name="butterfly" className="craft desk-butterfly" />
      <Icon name="heart" className="craft desk-heart" />
    </div>
  )
}
