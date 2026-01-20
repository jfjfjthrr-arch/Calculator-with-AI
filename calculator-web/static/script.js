class Calculator {
    constructor() {
        this.currentExpression = '0';
        this.result = '0';
        this.isCalculated = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadHistory();
        this.setupKeyboard();
    }

    bindEvents() {
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.handleAction(action);
            });
        });

        document.getElementById('clear-history').addEventListener('click', () => {
            this.clearHistory();
        });
    }

    handleAction(action) {
        if (this.isCalculated && !['clear', 'backspace'].includes(action)) {
            if ('0123456789.('.includes(action)) {
                this.currentExpression = '';
            }
            this.isCalculated = false;
        }

        switch(action) {
            case 'clear':
                this.clear();
                break;
            case 'backspace':
                this.backspace();
                break;
            case '=':
                this.calculate();
                break;
            case 'sin':
            case 'cos':
            case 'tan':
            case 'sqrt':
            case 'log':
            case 'ln':
            case 'exp':
                this.addFunction(action);
                break;
            case 'π':
                this.addSymbol('π');
                break;
            case 'e':
                this.addSymbol('e');
                break;
            default:
                this.addSymbol(action);
        }

        this.updateDisplay();
    }

    addSymbol(symbol) {
        if (this.currentExpression === '0' && symbol !== '.') {
            this.currentExpression = symbol;
        } else {
            this.currentExpression += symbol;
        }
    }

    addFunction(func) {
        if (this.currentExpression === '0') {
            this.currentExpression = `${func}(`;
        } else {
            this.currentExpression += `${func}(`;
        }
    }

    clear() {
        this.currentExpression = '0';
        this.result = '0';
        this.updateAIOutput('Введите выражение для анализа...');
    }

    backspace() {
        if (this.currentExpression.length > 1) {
            this.currentExpression = this.currentExpression.slice(0, -1);
        } else {
            this.currentExpression = '0';
        }
    }

    async calculate() {
        if (this.currentExpression === '0') return;

        try {
            const response = await fetch('/calculate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    expression: this.currentExpression
                })
            });

            const data = await response.json();

            if (data.success) {
                this.result = data.result;
                this.updateAIOutput(data.explanation);
                this.isCalculated = true;
                this.loadHistory();
            } else {
                this.result = data.error;
                this.updateAIOutput(`Ошибка: ${data.error}`);
            }
        } catch (error) {
            this.result = 'Ошибка';
            this.updateAIOutput('Ошибка соединения с сервером');
        }
    }

    updateDisplay() {
        const exprElement = document.getElementById('expression');
        const resultElement = document.getElementById('result');

        exprElement.textContent = this.currentExpression;
        resultElement.textContent = this.result;

        if (this.result === '0') {
            resultElement.style.color = '#10b981';
        } else if (this.result.toString().includes('Ошибка')) {
            resultElement.style.color = '#ef4444';
        } else {
            resultElement.style.color = '#10b981';
        }
    }

    updateAIOutput(text) {
        const aiOutput = document.getElementById('ai-output');
        aiOutput.textContent = text;

        if (text.includes('Ошибка')) {
            aiOutput.style.color = '#ef4444';
        } else {
            aiOutput.style.color = '#cbd5e1';
        }
    }

    async loadHistory() {
        try {
            const response = await fetch('/history');
            const history = await response.json();
            this.renderHistory(history);
        } catch (error) {
            console.error('Error loading history:', error);
        }
    }

    renderHistory(history) {
        const historyList = document.getElementById('history-list');

        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">История пуста</div>';
            return;
        }

        historyList.innerHTML = history.map(item => `
            <div class="history-item" onclick="calculator.selectFromHistory('${item.expression.replace(/'/g, "\\'")}')">
                <div class="history-time">${item.timestamp}</div>
                <div class="history-expr">${this.escapeHtml(item.expression)}</div>
                <div class="history-result">= ${item.result}</div>
            </div>
        `).join('');
    }

    async clearHistory() {
        if (!confirm('Очистить всю историю вычислений?')) return;

        try {
            await fetch('/history/clear', {
                method: 'POST'
            });
            this.loadHistory();
        } catch (error) {
            console.error('Error clearing history:', error);
        }
    }

    selectFromHistory(expression) {
        this.currentExpression = expression;
        this.result = '0';
        this.isCalculated = false;
        this.updateDisplay();
        this.updateAIOutput('Введите выражение для анализа...');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            e.preventDefault();

            const key = e.key;

            if (key === 'Enter' || key === '=') {
                this.calculate();
            } else if (key === 'Escape') {
                this.clear();
            } else if (key === 'Backspace') {
                this.backspace();
            } else if (key === '(' || key === ')') {
                this.addSymbol(key);
            } else if ('0123456789.+-*/^'.includes(key)) {
                let symbol = key;
                if (key === '*') symbol = '×';
                if (key === '/') symbol = '÷';
                this.addSymbol(symbol);
            }
        });
    }
}

let calculator;

document.addEventListener('DOMContentLoaded', () => {
    calculator = new Calculator();
});