import { useEffect, useState, type CSSProperties, type Dispatch } from 'react';
import {
  combinedOrder,
  displayName,
  orderListText,
  picksOf,
  remainingFor,
  spentBy,
  type Action,
  type Kid,
} from '../state';
import { celebrate } from '../confetti';
import { GiftImage } from './GiftCard';

interface Props {
  kids: Kid[];
  dispatch: Dispatch<Action>;
  saved?: boolean;
  savedAt?: string;
  alreadySaved?: boolean;
}

export function Summary({ kids, dispatch, saved = false, savedAt, alreadySaved = false }: Props) {
  const familyTotal = kids.reduce((sum, k) => sum + spentBy(k), 0);
  const giftCount = kids.reduce((sum, k) => sum + picksOf(k).reduce((s, p) => s + p.qty, 0), 0);
  const order = combinedOrder(kids);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!saved && familyTotal > 0) celebrate();
  }, [familyTotal, saved]);

  const copyOrder = async () => {
    try {
      await navigator.clipboard.writeText(orderListText(kids));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this order list:', orderListText(kids));
    }
  };

  const downloadOrder = () => {
    const blob = new Blob([orderListText(kids)], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gift-elves-order.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="summary">
      <div className="panel summary-hero">
        <h2>{saved ? 'Saved session' : "🎉 Look at all the good you're doing!"}</h2>
        <p>
          Together you picked <strong>{giftCount}</strong> {giftCount === 1 ? 'gift' : 'gifts'} worth{' '}
          <strong>${familyTotal.toLocaleString()}</strong>.
        </p>
        {savedAt && (
          <p className="muted small">Saved {new Date(savedAt).toLocaleString()}</p>
        )}
        <div className="summary-actions no-print">
          <button type="button" className="btn ghost" onClick={() => window.print()}>
            🖨️ Print list
          </button>
          {saved ? (
            <button type="button" className="btn secondary" onClick={() => dispatch({ type: 'closeSavedSession' })}>
              ← Back
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn primary"
                onClick={() => dispatch({ type: 'saveSession' })}
              >
                {alreadySaved ? '✅ Session saved' : '💾 Save this session'}
              </button>
              <button type="button" className="btn ghost" onClick={() => dispatch({ type: 'goTo', phase: 'shopping' })}>
                ← Back to shopping
              </button>
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  const warning = alreadySaved
                    ? 'Clear every basket and start over? This saved session will stay in Saved sessions.'
                    : 'This session is not saved yet. Clear every basket and start over?';
                  if (window.confirm(warning)) dispatch({ type: 'resetPicks' });
                }}
              >
                Start over
              </button>
            </>
          )}
        </div>
        {!saved && alreadySaved && (
          <p className="muted small save-note">You can open this later from Saved sessions on the setup screen.</p>
        )}
      </div>

      <article className="panel order-list">
        <header className="order-list-header">
          <div>
            <h3>Order list</h3>
            <p className="muted small">Every gift, with how many to order for all kids combined.</p>
          </div>
          <div className="summary-actions no-print">
            <button type="button" className="btn ghost" onClick={copyOrder}>
              {copied ? 'Copied!' : 'Copy list'}
            </button>
            <button type="button" className="btn ghost" onClick={downloadOrder}>
              Download list
            </button>
          </div>
        </header>
        {order.length === 0 ? (
          <p className="muted">No gifts picked yet.</p>
        ) : (
          <table className="order-table">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">How many</th>
                <th scope="col">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.map(({ gift, qty }) => (
                <tr key={gift.id}>
                  <td>
                    <a href={gift.url} target="_blank" rel="noreferrer">
                      {gift.name}
                    </a>
                  </td>
                  <td>{qty}</td>
                  <td>${(gift.price * qty).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{giftCount}</td>
                <td>${familyTotal.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </article>

      <div className="summary-grid">
        {kids.map((kid, i) => {
          const picks = picksOf(kid);
          return (
            <article key={kid.id} className="panel summary-kid" style={{ '--kid-color': kid.color } as CSSProperties}>
              <header>
                <span className="turn-avatar" aria-hidden="true">
                  {kid.avatar}
                </span>
                <div>
                  <h3>{displayName(kid, i)}</h3>
                  <span className="muted small">
                    Spent ${spentBy(kid).toLocaleString()} of ${kid.budget.toLocaleString()}
                    {remainingFor(kid) > 0 && ` · $${remainingFor(kid)} left`}
                  </span>
                </div>
              </header>
              {picks.length === 0 ? (
                <p className="muted">No gifts picked yet.</p>
              ) : (
                <ul className="summary-list">
                  {picks.map(({ gift, qty }) => (
                    <li key={gift.id}>
                      <GiftImage gift={gift} size="small" />
                      <a href={gift.url} target="_blank" rel="noreferrer">
                        {qty > 1 && `${qty} × `}
                        {gift.name}
                      </a>
                      <span className="price">${(gift.price * qty).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>

      <p className="muted small summary-note">
        Ready to give? Use the order list above, click any gift to open it on World Vision's site, or visit the{' '}
        <a href="https://donate.worldvision.org/giftcatalog" target="_blank" rel="noreferrer">
          full Gift Catalog
        </a>
        .
      </p>
    </section>
  );
}
