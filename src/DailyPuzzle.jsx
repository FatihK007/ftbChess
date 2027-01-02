import React, { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";

const PUZZLES = {
  "mate-h8": {
    title: "Köşeye sıkışan şah",
    subtitle: "Beyaz oynar ve tek hamlede mat eder.",
    difficulty: "Kolay",
    fen: "7k/8/5KQ1/8/8/8/8/8 w - - 0 1",
    from: "g6",
    to: "g7",
    hint: "Vezirini şahın hemen yanındaki, beyaz şahın koruduğu kareye götür."
  },
  "mate-a8": {
    title: "Diğer köşe",
    subtitle: "Beyaz oynar ve tek hamlede mat eder.",
    difficulty: "Kolay",
    fen: "k7/8/1QK5/8/8/8/8/8 w - - 0 1",
    from: "b6",
    to: "b7",
    hint: "Vezirinle şahın kaçış karelerini kapat; beyaz şahın korumasını kullan."
  }
};
const GLYPHS = {
  w: { k:"♔", q:"♕", r:"♖", b:"♗", n:"♘", p:"♙" },
  b: { k:"♚", q:"♛", r:"♜", b:"♝", n:"♞", p:"♟" }
};

function PuzzlePiece({piece}) {
  const [imageFailed,setImageFailed] = useState(false);
  const code = piece.color + piece.type;
  const label = ({k:"Şah",q:"Vezir",r:"Kale",b:"Fil",n:"At",p:"Piyon"})[piece.type] || "Satranç taşı";
  if (imageFailed) {
    return <span className={"chess-piece-svg chess-piece-fallback puzzle-piece-image " + (piece.color==="w"?"white-piece":"black-piece")} role="img" aria-label={(piece.color==="w"?"Beyaz ":"Siyah ")+label}>{GLYPHS[piece.color][piece.type]}</span>;
  }
  return <img
    className={"chess-piece-svg puzzle-piece-image " + (piece.color==="w"?"white-piece":"black-piece")}
    src={"https://raw.githubusercontent.com/BarioIsCoding/Sahne-Chess-Checkers-Pieces/main/chess/"+code+".svg"}
    alt={(piece.color==="w"?"Beyaz ":"Siyah ")+label}
    draggable="false"
    loading="eager"
    onError={()=>setImageFailed(true)}
  />;
}

export default function DailyPuzzle({ api, token, user, onSolved }) {
  const [puzzleId, setPuzzleId] = useState("mate-h8");
  const [date, setDate] = useState("");
  const [fen, setFen] = useState(PUZZLES["mate-h8"].fen);
  const [selected, setSelected] = useState(null);
  const [hintVisible, setHintVisible] = useState(false);
  const [solved, setSolved] = useState(false);
  const [alreadySolved, setAlreadySolved] = useState(false);
  const [rewardText, setRewardText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const puzzle = PUZZLES[puzzleId] || PUZZLES["mate-h8"];
  const game = useMemo(() => new Chess(fen), [fen]);
  const board = game.board();
  const equippedPieces = user?.equipped?.pieces;
  const equippedPieceClasses =
    (typeof equippedPieces==="string" ? "pieces-black-"+equippedPieces.replace(/^pieces-/,"") : "")
    +" "+(equippedPieces?.white ? "pieces-white-"+equippedPieces.white.replace(/^pieces-/,"") : "")
    +" "+(equippedPieces?.black ? "pieces-black-"+equippedPieces.black.replace(/^pieces-/,"") : "");
  const puzzleBoardClass = "daily-puzzle-board chessboard "+(user?.equipped?.board||"")+" "+equippedPieceClasses;

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(api + "/api/puzzles/daily", {
          headers: { Authorization: "Bearer " + token }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Günün bulmacası yüklenemedi.");
        if (!active) return;
        const nextId = PUZZLES[data.id] ? data.id : "mate-h8";
        setPuzzleId(nextId);
        setDate(data.date || "");
        if(data.solved){const completed=new Chess(PUZZLES[nextId].fen);completed.move({from:PUZZLES[nextId].from,to:PUZZLES[nextId].to,promotion:"q"});setFen(completed.fen());}
        else setFen(PUZZLES[nextId].fen);
        setAlreadySolved(!!data.solved);
        setSolved(!!data.solved);
        setRewardText(data.solved ? "Bugünün bulmacasını zaten çözdün. Yarın yeni bir bulmaca seni bekliyor." : "");
      } catch (loadError) {
        if (active) setError(loadError.message || "Bulmaca yüklenemedi.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [api, token]);

  async function chooseSquare(square) {
    if (loading || solved || submitting) return;
    if (square === puzzle.from) {
      setSelected(current => current === square ? null : square);
      return;
    }
    if (selected !== puzzle.from) return;
    if (square !== puzzle.to) {
      setError("Bu hamle mat etmiyor. Başka bir kare dene.");
      return;
    }
    const next = new Chess(fen);
    try {
      const move = next.move({ from: selected, to: square, promotion: "q" });
      if (!move || !next.isCheckmate()) {
        setError("Hamle doğru görünmüyor. Yeniden dene.");
        return;
      }
      setFen(next.fen());
      setSelected(null);
      setSolved(true);
      setError("");
      setSubmitting(true);
      try {
        const response = await fetch(api + "/api/puzzles/daily/solve", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ puzzleId, from: selected, to: square })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Ödül doğrulanamadı.");
        setAlreadySolved(true);
        setRewardText(data.alreadySolved
          ? "Bulmacayı daha önce tamamlamışsın."
          : "Tebrikler! " + data.reward + " Coin kazandın. Yeni bakiyen: " + Number(data.coins || 0).toLocaleString("tr-TR") + " Coin.");
        onSolved?.(data);
      } catch (rewardError) {
        setSolved(false);
        setFen(puzzle.fen);
        setSelected(null);
        setRewardText("");
        setError("Hamle doğru; ödül sunucuda doğrulanamadı. Bağlantı düzeldiğinde aynı hamleyi yeniden deneyebilirsin. " + (rewardError.message || ""));
      } finally {
        setSubmitting(false);
      }
    } catch {
      setError("Bu hamle yapılamıyor.");
    }
  }

  function resetPuzzle() {
    if (alreadySolved) return;
    setFen(puzzle.fen);
    setSelected(null);
    setSolved(false);
    setHintVisible(false);
    setRewardText("");
    setError("");
  }

  return (
    <div className="page daily-puzzle-page">
      <section className="daily-puzzle-heading">
        <div>
          <span className="eyebrow">HER GÜN YENİ BİR MEYDAN OKUMA</span>
          <h2>Günün satranç bulmacası</h2>
          <p>En iyi hamleyi bul, tahtada matı tamamla ve günlük Coin ödülünü kazan.</p>
        </div>
        <div className="puzzle-date-card"><span>BUGÜNÜN BULMACASI</span><b>{date || "Günlük görev"}</b><small>♟ Her gün yenilenir</small></div>
      </section>
      <section className="daily-puzzle-layout">
        <div className="daily-puzzle-board-wrap">
          <div className={puzzleBoardClass}>
            {board.map((row, rowIndex) => row.map((piece, colIndex) => {
              const square = String.fromCharCode(97 + colIndex) + (8 - rowIndex);
              const dark = (rowIndex + colIndex) % 2 !== 0;
              const isSelected = selected === square;
              const isTarget = selected === puzzle.from && square === puzzle.to;
              return (
                <button
                  type="button"
                  key={square}
                  className={"puzzle-square " + (dark ? "dark" : "light") + (isSelected ? " selected" : "") + (isTarget ? " target" : "")}
                  onClick={() => chooseSquare(square)}
                  aria-label={square + (piece ? " " + piece.color + " " + piece.type : " boş")}
                  disabled={loading || solved || submitting || alreadySolved}
                >
                  {piece && <PuzzlePiece piece={piece}/>}
                  {rowIndex === 7 && <small className="puzzle-file-label">{String.fromCharCode(97 + colIndex)}</small>}
                  {colIndex === 0 && <small className="puzzle-rank-label">{8 - rowIndex}</small>}
                </button>
              );
            }))}
          </div>
          <div className="puzzle-board-footer"><span>♔ Beyaz oynar</span><span>Matı bul</span></div>
        </div>
        <aside className="daily-puzzle-info panel">
          <div className="puzzle-info-top"><span className="pill">GÜNLÜK GÖREV</span><span className="puzzle-difficulty">{puzzle.difficulty}</span></div>
          <h3>{puzzle.title}</h3>
          <p>{puzzle.subtitle}</p>
          <div className="puzzle-turn-indicator"><span className="puzzle-turn-dot"/> Beyazın sırası</div>
          <div className="puzzle-reward"><span>Günlük ödül</span><b>🪙 20 Coin</b></div>
          {loading && <p className="muted">Bulmaca hazırlanıyor…</p>}
          {solved && <div className="puzzle-solved-message"><b>♛ ŞAH MAT!</b><span>{rewardText || "Doğru hamle, tebrikler!"}</span></div>}
          {!solved && <div className="puzzle-actions">
            <button type="button" className="secondary full" onClick={() => setHintVisible(value => !value)}>{hintVisible ? "İpucunu gizle" : "İpucu göster"}</button>
            {hintVisible && <p className="puzzle-hint">{puzzle.hint}</p>}
            <button type="button" className="primary full" onClick={resetPuzzle}>↻ Yeniden başla</button>
          </div>}
          {error && <p className="puzzle-feedback">{error}</p>}
          {alreadySolved && !solved && <p className="muted">Bugünün ödülünü aldın.</p>}
          <small className="puzzle-footer-note">İpucu kullanmak ödülünü etkilemez. Her hesap günde bir kez ödül kazanabilir.</small>
        </aside>
      </section>
    </div>
  );
}
