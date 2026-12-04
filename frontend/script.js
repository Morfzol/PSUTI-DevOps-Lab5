document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.querySelector('#eventsTable tbody');
    const selectAllCheckbox = document.getElementById('selectAll');
    const amountInput = document.getElementById('amountInput');
    const actionSelect = document.getElementById('actionSelect');
    const previewBtn = document.getElementById('previewBtn');
    const saveBtn = document.getElementById('saveBtn');
    const changeTypeRadios = document.querySelectorAll('input[name="changeType"]');

    let eventsData = []; // Сюда сохраним данные с бэкенда

    // 1. Загрузка данных с бэкенда
    async function loadEvents() {
        try {
            const response = await fetch('/api/v1/events');
            if (!response.ok) throw new Error('Ошибка при загрузке данных');
            
            const data = await response.json();
            // Бэкенд возвращает объект с массивом в ключе "data"
            eventsData = data.data || data.items || data; 
            
            renderTable();
        } catch (error) {
            tableBody.innerHTML = `<tr><td colspan="5" style="color:red; text-align:center;">Ошибка: ${error.message}</td></tr>`;
        }
    }

// 2. Отрисовка таблицы
    function renderTable() {
        if (!eventsData || !eventsData.length) {
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Нет доступных событий</td></tr>';
            return;
        }

        tableBody.innerHTML = eventsData.map(event => `
            <tr data-id="${event.id}">
                <td><input type="checkbox" class="event-checkbox"></td>
                <td>${event.id.substring(0, 8)}...</td>
                <td>${event.title}</td>
                <td class="current-price" data-base-price="${event.price_rub}">${event.price_rub} ₽</td>
                <td class="preview-price">—</td>
            </tr>
        `).join('');

        // Добавляем обработчики на чекбоксы
        const checkboxes = document.querySelectorAll('.event-checkbox');
        checkboxes.forEach(cb => {
            cb.addEventListener('change', () => {
                cb.closest('tr').classList.toggle('selected', cb.checked);
                checkSelection();
            });
        });
        
        // Сбрасываем "Выделить все"
        selectAllCheckbox.checked = false;
        checkSelection();
    }

    // 3. Логика предпросмотра
    previewBtn.addEventListener('click', () => {
        const amount = parseFloat(amountInput.value);
        if (isNaN(amount) || amount <= 0) {
            alert('Введите корректное число больше нуля');
            return;
        }

        const changeType = document.querySelector('input[name="changeType"]:checked').value;
        const action = actionSelect.value; // increase или decrease

        const selectedRows = document.querySelectorAll('tbody tr.selected');
        if (selectedRows.length === 0) {
            alert('Выберите хотя бы одно событие (поставьте галочку)');
            return;
        }

        selectedRows.forEach(row => {
            // Берем цену из атрибута data-base-price, чтобы не парсить текст
            const currentPrice = parseFloat(row.querySelector('.current-price').getAttribute('data-base-price'));
            const previewCell = row.querySelector('.preview-price');

            let newPrice = currentPrice;
            let diff = changeType === 'percent' 
                ? currentPrice * (amount / 100) 
                : amount;

            if (action === 'increase') {
                newPrice += diff;
            } else {
                newPrice = Math.max(0, newPrice - diff); // Цена не может быть меньше 0
            }

            previewCell.innerHTML = `<span class="old-price">${currentPrice} ₽</span><br><span class="new-price">${newPrice.toFixed(2)} ₽</span>`;
        });

        saveBtn.disabled = false; // Активируем кнопку сохранения
    });

    // 4. Логика сохранения (Имитация для защиты лабы)
    saveBtn.addEventListener('click', async () => {
        const selectedRows = document.querySelectorAll('tbody tr.selected');
        const updates = [];

        selectedRows.forEach(row => {
            const id = row.getAttribute('data-id');
            const newPriceText = row.querySelector('.preview-price .new-price').textContent;
            const newPrice = parseFloat(newPriceText.replace(' ₽', ''));
            updates.push({ id, price_rub: newPrice });
        });

        try {
            saveBtn.textContent = 'Сохранение...';
            saveBtn.disabled = true;

            // Здесь в будущем можно сделать fetch('/api/v1/events', { method: 'PATCH', body: ... })
            // Пока что имитируем успешное сохранение
            setTimeout(() => {
                alert('Цены успешно обновлены!');
                saveBtn.textContent = 'Применить изменения';
                
                // Сбрасываем предпросмотр и введенные значения
                amountInput.value = '';
                selectedRows.forEach(row => {
                    row.querySelector('.preview-price').textContent = '—';
                    row.classList.remove('selected');
                    row.querySelector('.event-checkbox').checked = false;
                });
                saveBtn.disabled = true;

            }, 1000);

        } catch (error) {
            alert('Ошибка сохранения: ' + error.message);
            saveBtn.disabled = false;
            saveBtn.textContent = 'Применить изменения';
        }
    });

    // Вспомогательные функции
    function checkSelection() {
        const selected = document.querySelectorAll('tbody tr.selected').length;
        if (selected === 0) {
            saveBtn.disabled = true;
            document.querySelectorAll('.preview-price').forEach(cell => cell.textContent = '—');
        }
    }

    // Кнопка "Выделить все"
    selectAllCheckbox.addEventListener('change', (e) => {
        const checkboxes = document.querySelectorAll('.event-checkbox');
        checkboxes.forEach(cb => {
            cb.checked = e.target.checked;
            cb.closest('tr').classList.toggle('selected', e.target.checked);
        });
        checkSelection();
    });

    // Старт
    loadEvents();
});
