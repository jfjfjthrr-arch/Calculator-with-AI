from flask import Flask, render_template, request, jsonify
import math
import json
import os
from datetime import datetime

app = Flask(__name__)


class AICalculator:
    def __init__(self):
        self.history = []
        self.load_history()

    def calculate(self, expression):
        try:
            expression = expression.strip()
            calc_expr = expression.replace('÷', '/').replace('×', '*').replace('^', '**')
            calc_expr = calc_expr.replace('π', 'math.pi').replace('e', 'math.e')

            if any(func in calc_expr.lower() for func in ['sqrt', 'sin', 'cos', 'tan', 'log', 'ln', 'exp']):
                result = self._eval_with_functions(calc_expr)
            else:
                result = eval(calc_expr, {"__builtins__": {}}, {"math": math})

            if isinstance(result, float):
                if result.is_integer():
                    result = int(result)
                else:
                    result = round(result, 10)

            explanation = self._generate_explanation(expression, result)

            history_item = {
                'timestamp': datetime.now().strftime("%H:%M:%S"),
                'expression': expression,
                'result': result,
                'explanation': explanation
            }
            self.history.append(history_item)
            self.save_history()

            return {'success': True, 'result': result, 'explanation': explanation}

        except ZeroDivisionError:
            return {'success': False, 'error': 'Деление на ноль'}
        except SyntaxError:
            return {'success': False, 'error': 'Синтаксическая ошибка'}
        except NameError:
            return {'success': False, 'error': 'Неизвестная функция'}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def _eval_with_functions(self, expression):
        expr = expression.lower()
        replacements = {
            'sin': 'math.sin',
            'cos': 'math.cos',
            'tan': 'math.tan',
            'sqrt': 'math.sqrt',
            'log': 'math.log10',
            'ln': 'math.log',
            'exp': 'math.exp',
        }
        for old, new in replacements.items():
            expr = expr.replace(old, new)
        return eval(expr, {"__builtins__": {}}, {"math": math})

    def _generate_explanation(self, expression, result):
        if '+' in expression:
            return f"Сложение: {expression} = {result}"
        elif '-' in expression:
            return f"Вычитание: {expression} = {result}"
        elif '*' in expression:
            return f"Умножение: {expression} = {result}"
        elif '/' in expression:
            return f"Деление: {expression} = {result}"
        elif '^' in expression:
            return f"Степень: {expression} = {result}"
        elif 'sin' in expression.lower():
            return f"Синус: {expression} = {result}"
        elif 'cos' in expression.lower():
            return f"Косинус: {expression} = {result}"
        elif 'tan' in expression.lower():
            return f"Тангенс: {expression} = {result}"
        elif 'sqrt' in expression.lower():
            return f"Корень: {expression} = {result}"
        elif 'log' in expression.lower():
            return f"Логарифм: {expression} = {result}"
        elif 'ln' in expression.lower():
            return f"Натуральный логарифм: {expression} = {result}"
        elif 'exp' in expression.lower():
            return f"Экспонента: {expression} = {result}"
        elif 'π' in expression:
            return f"С участием π (пи): {expression} = {result}"
        elif 'e' in expression:
            return f"С участием e: {expression} = {result}"
        else:
            return f"Вычислено: {expression} = {result}"

    def get_history(self):
        return self.history[-10:][::-1]

    def clear_history(self):
        self.history = []
        self.save_history()

    def save_history(self):
        try:
            with open('calculator_history.json', 'w', encoding='utf-8') as f:
                json.dump(self.history[-50:], f, ensure_ascii=False, indent=2)
        except:
            pass

    def load_history(self):
        try:
            if os.path.exists('calculator_history.json'):
                with open('calculator_history.json', 'r', encoding='utf-8') as f:
                    self.history = json.load(f)
        except:
            self.history = []


calculator = AICalculator()


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/calculate', methods=['POST'])
def calculate():
    data = request.get_json()
    expression = data.get('expression', '')
    result = calculator.calculate(expression)
    return jsonify(result)


@app.route('/history', methods=['GET'])
def get_history():
    return jsonify(calculator.get_history())


@app.route('/history/clear', methods=['POST'])
def clear_history():
    calculator.clear_history()
    return jsonify({'success': True})


@app.after_request
def add_header(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    return response


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)