<?php
/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2025 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

namespace Espo\Modules\Autocrm\Controllers;

use Espo\Core\Controllers\Record;
use Espo\Core\Api\Request;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use stdClass;

class Lead extends Record
{
    /**
     * @throws BadRequest
     * @throws Forbidden
     * @throws NotFound
     */
    public function postActionFindContacts(Request $request): stdClass
    {
        $data = $request->getParsedBody();

        $id = $data->id ?? null;

        if (!$id) {
            throw new BadRequest("Lead ID is required");
        }

        $lead = $this->getEntityManager()->getEntity('Lead', $id);

        if (!$lead) {
            throw new NotFound("Lead not found");
        }

        if (!$this->getAcl()->check($lead, 'read')) {
            throw new Forbidden();
        }

        $emailAddress = $lead->get('emailAddress');

        if (!$emailAddress) {
            return (object) [
                'contacts' => []
            ];
        }

        // Find contacts with the same email address
        // Email addresses in EspoCRM are stored in a separate entity
        $emailAddressRepository = $this->getEntityManager()->getRepository('EmailAddress');
        $emailAddressEntity = $emailAddressRepository->getByAddress($emailAddress);
        
        if (!$emailAddressEntity) {
            return (object) [
                'contacts' => []
            ];
        }

        $emailAddressId = $emailAddressEntity->getId();
        
        // Get all Contact entities linked to this email address
        $contacts = $emailAddressRepository->getEntityListByAddressId(
            $emailAddressId,
            null,
            'Contact',
            false
        );

        $result = [];
        foreach ($contacts as $contact) {
            if ($this->getAcl()->check($contact, 'read')) {
                $result[] = [
                    'id' => $contact->getId(),
                    'firstName' => $contact->get('firstName'),
                    'lastName' => $contact->get('lastName')
                ];
            }
        }

        return (object) [
            'contacts' => $result
        ];
    }
}

