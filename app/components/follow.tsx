import { Button } from '@astryxdesign/core/Button';
import { Wheel } from './wheel';

export function Follow() {
  return <section className="follow" aria-labelledby="follow-title"><div className="wrap">
    <div>
      <h2 id="follow-title">Follow the next chapter</h2>
      <p>New episodes are announced on Instagram</p>
      <Button size="lg" label="Follow on Instagram" href="https://www.instagram.com/kathaandkahini/" />
    </div>
    <Wheel />
  </div></section>;
}
