/**
 * Close-up views of the real product, used on the homepage where a
 * photograph has not been added yet. Content is the fictional Sharma family.
 */
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import { samplePerson } from '@/lib/sampleFamily';

const P = (id: string) => samplePerson(id)!;

export function HeroShot() {
  return (
    <div className="shot-stack" aria-label="Example: a family post and a relationship card" role="img">
      <div className="shot-card shot-post">
        <div className="shot-row"><Portrait person={P('priya')} size={40} /><div><strong>Priya Sharma</strong><span>London · 2 h ago</span></div></div>
        <p>Booked my flights for the Lucknow reunion! Dadi, keep the achaar ready 🥭</p>
        <div className="shot-react"><span>❤️ 🙏 🌟</span><span>12 · 4 comments</span></div>
      </div>
      <div className="shot-card shot-relate">
        <div className="shot-faces"><Portrait person={P('arjun')} size={36} /><span className="shot-line" /><Portrait person={P('rohan')} size={36} /></div>
        <span className="shot-eyebrow">Rohan is your</span>
        <strong className="shot-term">Chachera Bhai</strong>
        <span>your father’s brother’s son</span>
      </div>
      <div className="shot-card shot-pill"><Icon name="cake" size={16} />Mummy’s birthday is on Sunday</div>
    </div>
  );
}

export function ChatShot() {
  return (
    <div className="shot-stack" role="img" aria-label="Example: a family group chat">
      <div className="shot-card shot-chat">
        <div className="shot-row shot-chat-head"><span className="shot-group"><Icon name="users" size={18} /></span><div><strong>Cousins</strong><span>Arjun, Priya, Rohan, Meera</span></div></div>
        <div className="shot-msg">Who’s bringing the carrom board to Lucknow?</div>
        <div className="shot-msg">Anaya says she is. She can barely lift it 😄</div>
        <div className="shot-msg mine">I’ll carry it. Anaya can be captain.</div>
      </div>
    </div>
  );
}

export function BookShot() {
  return (
    <div className="shot-stack" role="img" aria-label="Example: a digital appreciation book">
      <div className="shot-book">
        <span className="shot-eyebrow">An appreciation book</span>
        <strong>Dadi at 88</strong>
        <span>Through the eyes of those who love her</span>
        <div className="shot-faces" style={{ marginTop: 18 }}>
          {['priya', 'vikram', 'meera', 'rohan', 'arjun'].map((id) => <Portrait key={id} person={P(id)} size={30} />)}
        </div>
        <span className="shot-small">14 messages · 3 voice notes</span>
      </div>
    </div>
  );
}

export function VoiceShot() {
  return (
    <div className="shot-stack" role="img" aria-label="Example: a voice note with its original Hindi transcript and English translation">
      <div className="shot-card shot-voice">
        <div className="shot-row"><Portrait person={P('kamala')} size={40} /><div><strong>Kamala Devi Sharma</strong><span>Voice note · Hindi · 1:34</span></div></div>
        <div className="shot-wave" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ height: 6 + ((i * 37) % 26) }} />)}</div>
        <p className="shot-orig">“Pehle aam ko dhoop mein do din sukhana…”</p>
        <p className="shot-trans">First dry the mangoes in the sun for two days…</p>
      </div>
    </div>
  );
}
