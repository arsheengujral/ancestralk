'use client';

import { useState } from 'react';
import { exitDemo, resetDemo } from '@/lib/demo';
import { resetSocialDemo } from '@/lib/social/demoClient';

/** The demo-mode strip shown above every app page. */
export default function DemoBar() {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="app-demo" role="region" aria-label="Demo mode">
      <span className="ui-badge-sim">Demo</span>
      <span className="app-demo-text">Fictional Sharma family<span className="app-demo-long"> · changes are saved only in this browser</span></span>
      <span className="app-demo-actions">
        {confirmReset ? (
          <>
            <span>Reset all demo changes?</span>
            <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => { resetSocialDemo(); resetDemo(); setConfirmReset(false); window.location.reload(); }}>Yes, reset</button>
            <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => setConfirmReset(false)}>Cancel</button>
          </>
        ) : (
          <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => setConfirmReset(true)}>Reset demo</button>
        )}
        <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => { exitDemo(); window.location.href = '/'; }}>Exit demo</button>
      </span>
    </div>
  );
}
