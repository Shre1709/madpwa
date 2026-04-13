// Store recipes in localStorage
const STORAGE_KEY = 'foodie_recipes';

function saveRecipes(recipes) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
}

function getRecipes() {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
}

function getRecipeId() {
    return 'recipe_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Update online/offline status indicator
function updateOnlineStatus() {
    const statusEl = document.getElementById('nav-status');
    const menuStatusEl = document.getElementById('menu-status');
    
    if (navigator.onLine) {
        if (statusEl) statusEl.textContent = '🟢 Online';
        if (menuStatusEl) menuStatusEl.textContent = '🟢 Online & Ready';
    } else {
        if (statusEl) statusEl.textContent = '🔴 Offline';
        if (menuStatusEl) menuStatusEl.textContent = '🔴 Offline Mode';
    }
}

// Update recipe count in menu
function updateRecipeCount() {
    const recipes = getRecipes();
    const countEl = document.getElementById('recipe-count');
    if (countEl) {
        countEl.textContent = 'Recipes: ' + recipes.length;
    }
}

// Export recipes as JSON
window.exportRecipes = function(event) {
    event.preventDefault();
    const recipes = getRecipes();
    
    if (recipes.length === 0) {
        M.toast({html: 'No recipes to export', classes: 'rounded orange'});
        return;
    }
    
    const dataStr = JSON.stringify(recipes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'foodie-recipes-' + new Date().toISOString().split('T')[0] + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    M.toast({html: 'Recipes exported!', classes: 'rounded green'});
};

// Clear all recipes with confirmation
window.clearAllRecipes = function(event) {
    event.preventDefault();
    const recipes = getRecipes();
    
    if (recipes.length === 0) {
        M.toast({html: 'No recipes to clear', classes: 'rounded orange'});
        return;
    }
    
    if (confirm('Are you sure you want to delete all ' + recipes.length + ' recipes? This cannot be undone.')) {
        saveRecipes([]);
        document.getElementById('recipe-list').innerHTML = '';
        updateRecipeCount();
        
        // Close the sidenav
        const sidenav = M.Sidenav.getInstance(document.querySelector('#mobile-menu'));
        sidenav.close();
        
        M.toast({html: 'All recipes cleared', classes: 'rounded red'});
    }
};

document.addEventListener('DOMContentLoaded', function() {
    // Initialize Sidenavs
    M.Sidenav.init(document.querySelectorAll('.sidenav'));

    const recipeList = document.querySelector('#recipe-list');
    const recipeForm = document.querySelector('#recipe-form');

    // Load recipes on startup
    function loadSavedRecipes() {
        const saved = getRecipes();
        recipeList.innerHTML = ''; // Clear
        
        if (saved.length === 0) {
            // Show default recipes
            const defaultRecipes = [
                {
                    id: 'demo-1',
                    title: 'Mediterranean Pasta',
                    ingredients: 'Pasta, Olives, Garlic, Basil, Olive Oil'
                },
                {
                    id: 'demo-2',
                    title: 'Grilled Salmon',
                    ingredients: 'Salmon Fillet, Lemon, Dill, Olive Oil, Salt, Pepper'
                },
                {
                    id: 'demo-3',
                    title: 'Margherita Pizza',
                    ingredients: 'Pizza Dough, Tomato Sauce, Fresh Mozzarella, Basil, Olive Oil'
                },
                {
                    id: 'demo-4',
                    title: 'Caesar Salad',
                    ingredients: 'Romaine Lettuce, Parmesan, Croutons, Caesar Dressing, Lemon'
                },
                {
                    id: 'demo-5',
                    title: 'Chicken Stir-Fry',
                    ingredients: 'Chicken Breast, Bell Peppers, Broccoli, Soy Sauce, Garlic, Ginger'
                },
                {
                    id: 'demo-6',
                    title: 'Mushroom Risotto',
                    ingredients: 'Arborio Rice, Mushrooms, White Wine, Parmesan, Butter, Onion'
                }
            ];
            
            defaultRecipes.forEach(recipe => renderRecipe(recipe));
        } else {
            saved.forEach(recipe => renderRecipe(recipe));
        }
        updateRecipeCount();
    }

    function renderRecipe(recipe) {
        const html = `
            <div class="card-glass anim-fade-in" data-recipe-id="${recipe.id}">
                <img src="https://picsum.photos/200?${recipe.id}" class="recipe-img" alt="${recipe.title}" loading="lazy">
                <div class="recipe-details">
                    <b>${escapeHtml(recipe.title)}</b>
                    <span>${escapeHtml(recipe.ingredients)}</span>
                </div>
                <button type="button" class="recipe-delete-btn" onclick="deleteRecipe(this)" aria-label="Delete recipe">
                    <i class="material-icons red-text">delete_outline</i>
                </button>
            </div>
        `;
        recipeList.insertAdjacentHTML('afterbegin', html);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // --- FUNCTION TO DELETE A RECIPE ---
    window.deleteRecipe = (buttonElement) => {
        const card = buttonElement.closest('.card-glass');
        const recipeId = card.dataset.recipeId;
        
        card.classList.add('anim-fade-out');
        
        setTimeout(() => {
            card.remove();
            
            // Remove from storage (demo recipes don't need to be saved)
            if (!recipeId.startsWith('demo')) {
                let recipes = getRecipes();
                recipes = recipes.filter(r => r.id !== recipeId);
                saveRecipes(recipes);
            }
            
            updateRecipeCount();
            M.toast({html: 'Recipe Removed', classes: 'rounded red'});
        }, 300);
    };

    // Load recipes on startup
    loadSavedRecipes();

    // Update online status on load
    updateOnlineStatus();
    
    // Listen for online/offline events
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    // --- ADD RECIPE LOGIC ---
    recipeForm.addEventListener('submit', evt => {
        evt.preventDefault();

        const title = document.getElementById('title').value.trim();
        const ingredients = document.getElementById('ingredients').value.trim();

        // Validation
        if (!title || !ingredients) {
            M.toast({html: 'Please fill in all fields', classes: 'rounded orange'});
            return;
        }

        // Create recipe object
        const recipe = {
            id: getRecipeId(),
            title: title,
            ingredients: ingredients
        };

        // Add to DOM
        renderRecipe(recipe);

        // Save to localStorage
        const recipes = getRecipes();
        recipes.push(recipe);
        saveRecipes(recipes);

        // UI Feedback & Reset
        M.toast({html: 'Recipe Added!', classes: 'rounded green'});
        updateRecipeCount();
        M.Sidenav.getInstance(document.querySelector('#side-form')).close();
        recipeForm.reset();
    });
});

// Service Worker Registration for Experiment 10
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => {
                console.log('%c✓ Service Worker Registered', 'color: #00b894; font-weight: bold');
                
                // Check for updates periodically
                setInterval(() => {
                    reg.update();
                }, 60000); // Check every minute
            })
            .catch(err => {
                console.error('%c✗ Service Worker Registration Failed', 'color: #d63031; font-weight: bold', err);
                M.toast({html: 'Offline mode may be limited', classes: 'rounded orange'});
            });
    });
} else {
    console.warn('Service Workers not supported in this browser');
}