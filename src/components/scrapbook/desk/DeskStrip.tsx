import { Icon } from '../Icon'
import { Scissors } from './Scissors'
import { LipGloss } from './LipGloss'
import { PlatformHeel } from './PlatformHeel'
import { MiniScrapbook } from './MiniScrapbook'
import { GlueStick } from './GlueStick'
import { Paperclip } from './Paperclip'
import { Stapler } from './Stapler'

/** On phones, strips of desk directly above and below the scrapbook with a few supplies on them. */
export function DeskStrip({ position }: { position: 'top' | 'bottom' }) {
  return (
    <div className={`desk-strip desk-strip-${position}`} aria-hidden="true">
      {position === 'top' ? (
        <>
          <Scissors className="strip-scissors" />
          <Paperclip className="strip-paperclip" />
          <Icon name="heart" className="craft strip-heart" />
          <LipGloss className="strip-gloss" />
        </>
      ) : (
        <>
          <PlatformHeel className="strip-heel" />
          <Stapler className="strip-stapler" />
          <Icon name="butterfly" className="craft strip-butterfly" />
          <GlueStick className="strip-glue" />
          <MiniScrapbook className="strip-scrapbook" />
        </>
      )}
    </div>
  )
}
