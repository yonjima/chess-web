class ChessGame {
    constructor(settings = {}) {
        this.gameMode = settings.gameMode || 'pvp';
        this.cpuDifficulty = settings.cpuDifficulty || 'medium';
        this.playerSide = settings.playerSide || 'w';
        this.cpuSide = this.playerSide === 'w' ? 'b' : 'w';
        
        this.board = this.createEmptyBoard();
        this.turn = 'w';
        this.history = [];
        this.selectedSquare = null;
        this.validMoves = [];
        this.isCpuThinking = false;
        
        this.pieceSymbols = {
            'w': { 'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔' },
            'b': { 'P': '♟', 'R': '♜', 'N': '♞', 'B': '♝', 'Q': '♛', 'K': '♚' }
        };
        
        this.pieceValues = {
            'P': 1, 'N': 3, 'B': 3, 'R': 5, 'Q': 9, 'K': 0
        };
        
        this.initializeBoard();
        this.setupInitialPosition();
        this.renderBoard();
        this.setupEventListeners();
        
        if (this.gameMode === 'cpu' && this.turn === this.cpuSide) {
            this.makeCpuMove();
        }
    }
    
    createEmptyBoard() {
        return Array(8).fill(null).map(() => Array(8).fill(null));
    }
    
    initializeBoard() {
        const boardElement = document.getElementById('board');
        boardElement.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                square.addEventListener('click', () => this.handleSquareClick(row, col));
                boardElement.appendChild(square);
            }
        }
    }
    
    setupInitialPosition() {
        const pieceOrder = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
        
        for (let col = 0; col < 8; col++) {
            this.board[0][col] = { side: 'b', type: pieceOrder[col] };
            this.board[1][col] = { side: 'b', type: 'P' };
            this.board[6][col] = { side: 'w', type: 'P' };
            this.board[7][col] = { side: 'w', type: pieceOrder[col] };
        }
    }
    
    renderBoard() {
        const squares = document.querySelectorAll('.square');
        
        squares.forEach(square => {
            const row = parseInt(square.dataset.row);
            const col = parseInt(square.dataset.col);
            const piece = this.board[row][col];
            
            square.innerHTML = '';
            square.classList.remove('selected', 'valid-move', 'has-piece');
            
            if (piece) {
                const pieceElement = document.createElement('span');
                pieceElement.className = 'piece';
                pieceElement.dataset.side = piece.side;
                pieceElement.dataset.type = piece.type;
                pieceElement.textContent = this.pieceSymbols[piece.side][piece.type];
                square.appendChild(pieceElement);
                square.classList.add('has-piece');
            }
        });
        
        if (this.selectedSquare) {
            const selectedElement = document.querySelector(`[data-row="${this.selectedSquare.row}"][data-col="${this.selectedSquare.col}"]`);
            selectedElement.classList.add('selected');
        }
        
        this.validMoves.forEach(move => {
            const moveElement = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`);
            moveElement.classList.add('valid-move');
        });
        
        this.updateTurnDisplay();
    }
    
    updateTurnDisplay() {
        const display = document.getElementById('turn-display');
        const modeDisplay = document.getElementById('game-mode');
        
        if (this.isCpuThinking) {
            display.textContent = 'CPU思考中...';
        } else {
            display.textContent = this.turn === 'w' ? '白の手番' : '黒の手番';
        }
        
        if (this.gameMode === 'cpu') {
            const playerColor = this.playerSide === 'w' ? '白' : '黒';
            modeDisplay.textContent = `CPU対戦 (あなた: ${playerColor})`;
        } else {
            modeDisplay.textContent = '対人戦';
        }
    }
    
    handleSquareClick(row, col) {
        if (this.isCpuThinking) return;
        
        if (this.gameMode === 'cpu' && this.turn === this.cpuSide) {
            return;
        }
        
        const piece = this.board[row][col];
        
        if (this.selectedSquare) {
            const isValidMove = this.validMoves.some(move => move.row === row && move.col === col);
            
            if (isValidMove) {
                this.makeMove(this.selectedSquare.row, this.selectedSquare.col, row, col);
                this.selectedSquare = null;
                this.validMoves = [];
                this.renderBoard();
                
                if (this.gameMode === 'cpu' && this.turn === this.cpuSide) {
                    setTimeout(() => this.makeCpuMove(), 500);
                }
                return;
            } else if (piece && piece.side === this.turn) {
                this.selectSquare(row, col);
                return;
            } else {
                this.selectedSquare = null;
                this.validMoves = [];
                this.renderBoard();
                return;
            }
        }
        
        if (piece && piece.side === this.turn) {
            this.selectSquare(row, col);
        }
    }
    
    selectSquare(row, col) {
        this.selectedSquare = { row, col };
        this.validMoves = this.getValidMoves(row, col);
        this.renderBoard();
    }
    
    makeMove(fromRow, fromCol, toRow, toCol) {
        this.saveToHistory();
        
        const piece = this.board[fromRow][fromCol];
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;
        
        this.turn = this.turn === 'w' ? 'b' : 'w';
        
        if (this.isCheckmate(this.turn)) {
            const winner = this.turn === 'w' ? '黒' : '白';
            setTimeout(() => alert(`チェックメイト！ ${winner}の勝利！`), 100);
        } else if (this.isInCheck(this.turn)) {
            setTimeout(() => alert('チェック！'), 100);
        }
    }
    
    getValidMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        let moves = [];
        
        switch (piece.type) {
            case 'P':
                moves = this.getPawnMoves(row, col, piece.side);
                break;
            case 'R':
                moves = this.getRookMoves(row, col);
                break;
            case 'N':
                moves = this.getKnightMoves(row, col);
                break;
            case 'B':
                moves = this.getBishopMoves(row, col);
                break;
            case 'Q':
                moves = this.getQueenMoves(row, col);
                break;
            case 'K':
                moves = this.getKingMoves(row, col);
                break;
        }
        
        return moves.filter(move => this.isValidSquare(move.row, move.col))
                   .filter(move => !this.wouldBeInCheck(row, col, move.row, move.col));
    }
    
    getPawnMoves(row, col, side) {
        const moves = [];
        const direction = side === 'w' ? -1 : 1;
        const startRow = side === 'w' ? 6 : 1;
        
        if (!this.board[row + direction][col]) {
            moves.push({ row: row + direction, col });
            
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push({ row: row + 2 * direction, col });
            }
        }
        
        for (const colOffset of [-1, 1]) {
            const newCol = col + colOffset;
            if (this.isValidSquare(row + direction, newCol)) {
                const targetPiece = this.board[row + direction][newCol];
                if (targetPiece && targetPiece.side !== side) {
                    moves.push({ row: row + direction, col: newCol });
                }
            }
        }
        
        return moves;
    }
    
    getRookMoves(row, col) {
        const moves = [];
        const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        
        for (const [dRow, dCol] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + i * dRow;
                const newCol = col + i * dCol;
                
                if (!this.isValidSquare(newRow, newCol)) break;
                
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (targetPiece.side !== this.board[row][col].side) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
            }
        }
        
        return moves;
    }
    
    getKnightMoves(row, col) {
        const moves = [];
        const knightMoves = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];
        
        for (const [dRow, dCol] of knightMoves) {
            const newRow = row + dRow;
            const newCol = col + dCol;
            
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || targetPiece.side !== this.board[row][col].side) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        
        return moves;
    }
    
    getBishopMoves(row, col) {
        const moves = [];
        const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
        
        for (const [dRow, dCol] of directions) {
            for (let i = 1; i < 8; i++) {
                const newRow = row + i * dRow;
                const newCol = col + i * dCol;
                
                if (!this.isValidSquare(newRow, newCol)) break;
                
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (targetPiece.side !== this.board[row][col].side) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
            }
        }
        
        return moves;
    }
    
    getQueenMoves(row, col) {
        return [...this.getRookMoves(row, col), ...this.getBishopMoves(row, col)];
    }
    
    getKingMoves(row, col) {
        const moves = [];
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],           [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];
        
        for (const [dRow, dCol] of directions) {
            const newRow = row + dRow;
            const newCol = col + dCol;
            
            if (this.isValidSquare(newRow, newCol)) {
                const targetPiece = this.board[newRow][newCol];
                if (!targetPiece || targetPiece.side !== this.board[row][col].side) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        }
        
        return moves;
    }
    
    isValidSquare(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }
    
    wouldBeInCheck(fromRow, fromCol, toRow, toCol) {
        const tempBoard = this.board.map(row => [...row]);
        const piece = tempBoard[fromRow][fromCol];
        tempBoard[toRow][toCol] = piece;
        tempBoard[fromRow][fromCol] = null;
        
        return this.isInCheckOnBoard(piece.side, tempBoard);
    }
    
    isInCheck(side) {
        return this.isInCheckOnBoard(side, this.board);
    }
    
    isInCheckOnBoard(side, board) {
        const kingPos = this.findKing(side, board);
        if (!kingPos) return false;
        
        const opponentSide = side === 'w' ? 'b' : 'w';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.side === opponentSide) {
                    const moves = this.getPieceMoves(row, col, piece.type, piece.side, board);
                    if (moves.some(move => move.row === kingPos.row && move.col === kingPos.col)) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }
    
    findKing(side, board) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.side === side && piece.type === 'K') {
                    return { row, col };
                }
            }
        }
        return null;
    }
    
    getPieceMoves(row, col, type, side, board) {
        const originalBoard = this.board;
        this.board = board;
        
        let moves = [];
        switch (type) {
            case 'P':
                moves = this.getPawnMoves(row, col, side);
                break;
            case 'R':
                moves = this.getRookMoves(row, col);
                break;
            case 'N':
                moves = this.getKnightMoves(row, col);
                break;
            case 'B':
                moves = this.getBishopMoves(row, col);
                break;
            case 'Q':
                moves = this.getQueenMoves(row, col);
                break;
            case 'K':
                moves = this.getKingMoves(row, col);
                break;
        }
        
        this.board = originalBoard;
        return moves.filter(move => this.isValidSquare(move.row, move.col));
    }
    
    isCheckmate(side) {
        if (!this.isInCheck(side)) return false;
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.side === side) {
                    const moves = this.getValidMoves(row, col);
                    if (moves.length > 0) {
                        return false;
                    }
                }
            }
        }
        
        return true;
    }
    
    saveToHistory() {
        this.history.push(this.board.map(row => [...row]));
    }
    
    undo() {
        if (this.history.length > 0) {
            this.board = this.history.pop();
            this.turn = this.turn === 'w' ? 'b' : 'w';
            this.selectedSquare = null;
            this.validMoves = [];
            this.renderBoard();
        }
    }
    
    newGame() {
        this.board = this.createEmptyBoard();
        this.turn = 'w';
        this.history = [];
        this.selectedSquare = null;
        this.validMoves = [];
        this.setupInitialPosition();
        this.renderBoard();
    }
    
    async makeCpuMove() {
        if (this.gameMode !== 'cpu' || this.turn !== this.cpuSide || this.isCpuThinking) {
            return;
        }
        
        this.isCpuThinking = true;
        this.updateTurnDisplay();
        
        const allMoves = this.getAllValidMoves(this.cpuSide);
        if (allMoves.length === 0) return;
        
        let bestMove;
        
        switch (this.cpuDifficulty) {
            case 'easy':
                bestMove = this.getRandomMove(allMoves);
                break;
            case 'medium':
                bestMove = this.getMediumMove(allMoves);
                break;
            case 'hard':
                bestMove = this.getHardMove(allMoves);
                break;
        }
        
        await this.delay(1000);
        
        this.makeMove(bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
        this.isCpuThinking = false;
        this.renderBoard();
    }
    
    getAllValidMoves(side) {
        const moves = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.side === side) {
                    const validMoves = this.getValidMoves(row, col);
                    validMoves.forEach(move => {
                        moves.push({
                            fromRow: row,
                            fromCol: col,
                            toRow: move.row,
                            toCol: move.col,
                            piece: piece
                        });
                    });
                }
            }
        }
        return moves;
    }
    
    getRandomMove(moves) {
        return moves[Math.floor(Math.random() * moves.length)];
    }
    
    getMediumMove(moves) {
        let bestMoves = [];
        let bestScore = -Infinity;
        
        for (const move of moves) {
            let score = 0;
            
            const capturedPiece = this.board[move.toRow][move.toCol];
            if (capturedPiece) {
                score += this.pieceValues[capturedPiece.type];
            }
            
            if (this.wouldBeInCheck(move.fromRow, move.fromCol, move.toRow, move.toCol)) {
                score -= 10;
            }
            
            if (score > bestScore) {
                bestScore = score;
                bestMoves = [move];
            } else if (score === bestScore) {
                bestMoves.push(move);
            }
        }
        
        return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }
    
    getHardMove(moves) {
        let bestMove = null;
        let bestScore = -Infinity;
        
        for (const move of moves) {
            const score = this.evaluateMove(move, 2);
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        
        return bestMove || this.getRandomMove(moves);
    }
    
    evaluateMove(move, depth) {
        const tempBoard = this.board.map(row => [...row]);
        const piece = tempBoard[move.fromRow][move.fromCol];
        const capturedPiece = tempBoard[move.toRow][move.toCol];
        
        tempBoard[move.toRow][move.toCol] = piece;
        tempBoard[move.fromRow][move.fromCol] = null;
        
        let score = 0;
        
        if (capturedPiece) {
            score += this.pieceValues[capturedPiece.type];
        }
        
        score += this.evaluatePosition(tempBoard, this.cpuSide);
        score -= this.evaluatePosition(tempBoard, this.playerSide);
        
        if (depth > 0) {
            const opponentMoves = this.getAllValidMovesOnBoard(this.playerSide, tempBoard);
            if (opponentMoves.length > 0) {
                let maxOpponentScore = -Infinity;
                for (const opponentMove of opponentMoves.slice(0, 5)) {
                    const opponentScore = this.evaluateMoveOnBoard(opponentMove, tempBoard, depth - 1);
                    maxOpponentScore = Math.max(maxOpponentScore, opponentScore);
                }
                score -= maxOpponentScore * 0.5;
            }
        }
        
        return score;
    }
    
    evaluatePosition(board, side) {
        let score = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.side === side) {
                    score += this.pieceValues[piece.type];
                    
                    if (piece.type === 'P') {
                        if (side === 'w') {
                            score += (6 - row) * 0.1;
                        } else {
                            score += (row - 1) * 0.1;
                        }
                    }
                    
                    if (piece.type === 'K') {
                        if (row >= 2 && row <= 5 && col >= 2 && col <= 5) {
                            score += 0.2;
                        }
                    }
                }
            }
        }
        return score;
    }
    
    getAllValidMovesOnBoard(side, board) {
        const originalBoard = this.board;
        this.board = board;
        
        const moves = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.side === side) {
                    const validMoves = this.getValidMoves(row, col);
                    validMoves.forEach(move => {
                        moves.push({
                            fromRow: row,
                            fromCol: col,
                            toRow: move.row,
                            toCol: move.col,
                            piece: piece
                        });
                    });
                }
            }
        }
        
        this.board = originalBoard;
        return moves;
    }
    
    evaluateMoveOnBoard(move, board, depth) {
        const tempBoard = board.map(row => [...row]);
        const piece = tempBoard[move.fromRow][move.fromCol];
        const capturedPiece = tempBoard[move.toRow][move.toCol];
        
        tempBoard[move.toRow][move.toCol] = piece;
        tempBoard[move.fromRow][move.fromCol] = null;
        
        let score = 0;
        if (capturedPiece) {
            score += this.pieceValues[capturedPiece.type];
        }
        
        return score;
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    setupEventListeners() {
        document.getElementById('btnNew').addEventListener('click', () => this.showSettings());
        document.getElementById('btnUndo').addEventListener('click', () => this.undo());
        document.getElementById('btnSettings').addEventListener('click', () => this.showSettings());
        
        document.getElementById('game-mode-select').addEventListener('change', (e) => {
            const cpuSettings = document.getElementById('cpu-settings');
            const sideSettings = document.getElementById('side-settings');
            if (e.target.value === 'cpu') {
                cpuSettings.style.display = 'block';
                sideSettings.style.display = 'block';
            } else {
                cpuSettings.style.display = 'none';
                sideSettings.style.display = 'none';
            }
        });
        
        document.getElementById('btnStartGame').addEventListener('click', () => this.startNewGame());
        document.getElementById('btnCancel').addEventListener('click', () => this.hideSettings());
    }
    
    showSettings() {
        const modal = document.getElementById('settings-modal');
        modal.classList.remove('hidden');
        
        document.getElementById('game-mode-select').value = this.gameMode;
        document.getElementById('cpu-difficulty').value = this.cpuDifficulty;
        document.getElementById('player-side').value = this.playerSide;
        
        const event = new Event('change');
        document.getElementById('game-mode-select').dispatchEvent(event);
    }
    
    hideSettings() {
        const modal = document.getElementById('settings-modal');
        modal.classList.add('hidden');
    }
    
    startNewGame() {
        const gameMode = document.getElementById('game-mode-select').value;
        const cpuDifficulty = document.getElementById('cpu-difficulty').value;
        const playerSide = document.getElementById('player-side').value;
        
        this.gameMode = gameMode;
        this.cpuDifficulty = cpuDifficulty;
        this.playerSide = playerSide;
        this.cpuSide = playerSide === 'w' ? 'b' : 'w';
        
        this.newGame();
        this.hideSettings();
        
        if (this.gameMode === 'cpu' && this.turn === this.cpuSide) {
            setTimeout(() => this.makeCpuMove(), 500);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.game = new ChessGame();
    window.game.showSettings();
});