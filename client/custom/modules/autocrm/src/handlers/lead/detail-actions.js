define('autocrm:handlers/lead/detail-actions', [], function () {

    var DetailActions = function() {};

    DetailActions.prototype.findContacts = function(view, data, action) {
        // Get the Lead ID from the current detail view
        let id = null;

        // Method 1: Get from the detail view in the DOM using viewId
        const $detailView = $('.detail[data-scope="Lead"]');
        if ($detailView.length) {
            const viewId = $detailView.attr('id');
            if (viewId) {
                // Try different ways to get the view object
                let viewObj = null;
                
                // Try Espo.app.getView(viewId)
                if (Espo.app && typeof Espo.app.getView === 'function') {
                    viewObj = Espo.app.getView(viewId);
                }
                
                // Try Espo.app.views[viewId]
                if (!viewObj && Espo.app && Espo.app.views && Espo.app.views[viewId]) {
                    viewObj = Espo.app.views[viewId];
                }
                
                // Try Espo.app.viewCache.get(viewId) if it exists
                if (!viewObj && Espo.app && Espo.app.viewCache && typeof Espo.app.viewCache.get === 'function') {
                    viewObj = Espo.app.viewCache.get(viewId);
                }
                
                // Try to get from the DOM element's data
                if (!viewObj && $detailView.length) {
                    const $el = $detailView;
                    if ($el.data && $el.data('view')) {
                        viewObj = $el.data('view');
                    }
                }
                
                if (viewObj && viewObj.model && viewObj.model.id) {
                    id = viewObj.model.id;
                }
            }
        }

        // Method 2: Get from URL fragment
        if (!id && Espo.app && Espo.app.router && typeof Espo.app.router.getFragment === 'function') {
            const fragment = Espo.app.router.getFragment();
            const match = fragment.match(/Lead\/view\/([a-f0-9]+)/);
            if (match && match[1]) {
                id = match[1];
            }
        }

        // Method 3: Get from window.location if router doesn't work
        if (!id) {
            const hash = window.location.hash || '';
            const match = hash.match(/#Lead\/view\/([a-f0-9]+)/);
            if (match && match[1]) {
                id = match[1];
            }
        }

        // Method 4: Try to get from this.view if it's set
        if (!id && this.view && this.view.model && this.view.model.id) {
            id = this.view.model.id;
        }

        if (!id) {
            Espo.Ui.warning('Lead ID is missing. Please try again.');
            return;
        }

        Espo.Ui.notify('...');

        Espo.Ajax.postRequest('Lead/action/findContacts', {id: id})
            .then(response => {
                Espo.Ui.notify(false);
                
                const contacts = response.contacts || [];
                
                if (contacts.length === 0) {
                    Espo.Ui.info('No contacts found with the same email address.');
                    return;
                }

                // Display contacts in a nice modal dialog
                // Helper function to escape HTML
                const escapeHtml = function(text) {
                    const div = document.createElement('div');
                    div.textContent = text;
                    return div.innerHTML;
                };
                
                let contactListHtml = '<div class="list-group" style="margin: 0;">';
                contacts.forEach(function(contact) {
                    const firstName = contact.firstName || '';
                    const lastName = contact.lastName || '';
                    const fullName = (firstName + ' ' + lastName).trim() || '(No name)';
                    contactListHtml += '<div class="list-group-item" style="padding: 12px 15px; border: 1px solid #e9ecef; border-radius: 5px; margin-bottom: 8px; background: #f8f9fa;">';
                    contactListHtml += '<i class="fas fa-user" style="margin-right: 10px; color: #667eea;"></i>';
                    contactListHtml += '<span style="color: #212529; font-size: 16px; font-weight: 500;">' + escapeHtml(fullName) + '</span>';
                    contactListHtml += '</div>';
                });
                contactListHtml += '</div>';

                // Create a beautiful modal dialog
                const modalId = 'autocrm-find-contacts-modal-' + Date.now();
                
                // Remove any existing modals first
                $('.autocrm-modal').remove();
                $('.autocrm-modal-backdrop').remove();
                
                // Create backdrop
                const backdrop = $('<div>').addClass('autocrm-modal-backdrop').css({
                    'position': 'fixed',
                    'top': '0',
                    'left': '0',
                    'width': '100%',
                    'height': '100%',
                    'background-color': 'rgba(0, 0, 0, 0.5)',
                    'z-index': '1040'
                });
                
                // Create modal container
                const modalContainer = $('<div>').attr('id', modalId).addClass('autocrm-modal').css({
                    'position': 'fixed',
                    'top': '0',
                    'left': '0',
                    'width': '100%',
                    'height': '100%',
                    'z-index': '1050',
                    'display': 'flex',
                    'align-items': 'center',
                    'justify-content': 'center'
                });
                
                // Create modal content
                const modalContent = $('<div>').css({
                    'background': '#fff',
                    'border-radius': '8px',
                    'box-shadow': '0 4px 20px rgba(0,0,0,0.3)',
                    'max-width': '500px',
                    'width': '90%',
                    'max-height': '80vh',
                    'overflow': 'auto',
                    'position': 'relative',
                    'border-radius': '8px'
                });
                
                // Create header
                const header = $('<div>').css({
                    'background': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    'color': 'white',
                    'padding': '20px',
                    'border-radius': '8px 8px 0 0',
                    'display': 'flex',
                    'justify-content': 'space-between',
                    'align-items': 'center'
                });
                
                const headerTitle = $('<h4>').css({
                    'margin': '0',
                    'font-weight': '600',
                    'font-size': '18px'
                }).html('<i class="fas fa-users" style="margin-right: 10px;"></i>Find Contacts - Results');
                
                const closeBtn = $('<button>').attr('type', 'button').css({
                    'background': 'transparent',
                    'border': 'none',
                    'color': 'white',
                    'font-size': '24px',
                    'cursor': 'pointer',
                    'opacity': '0.8',
                    'padding': '0',
                    'width': '30px',
                    'height': '30px',
                    'line-height': '30px'
                }).html('&times;').on('click', function() {
                    modalContainer.remove();
                    backdrop.remove();
                });
                
                header.append(headerTitle).append(closeBtn);
                
                // Create body
                const body = $('<div>').css({
                    'padding': '25px'
                });
                
                const infoText = $('<div>').css({
                    'margin-bottom': '20px'
                }).html('<p style="margin: 0; font-size: 15px; color: #495057;"><strong>Found <span style="color: #667eea; font-size: 18px;">' + contacts.length + '</span> contact(s) with the same email address:</strong></p>');
                
                body.append(infoText).append(contactListHtml);
                
                // Assemble modal (no footer)
                modalContent.append(header).append(body);
                modalContainer.append(modalContent);
                
                // Add to body
                $('body').append(backdrop).append(modalContainer);
                
                // Close on backdrop click
                backdrop.on('click', function() {
                    modalContainer.remove();
                    backdrop.remove();
                });
            })
            .catch(error => {
                Espo.Ui.notify(false);
                console.error('Error finding contacts:', error);
                let errorMessage = 'Error finding contacts';
                if (error.responseJSON && error.responseJSON.message) {
                    errorMessage = error.responseJSON.message;
                } else if (error.status) {
                    errorMessage = 'Error ' + error.status + ': ' + (error.statusText || 'Unknown error');
                }
                Espo.Ui.error(errorMessage);
            });
    };

    return DetailActions;
});

