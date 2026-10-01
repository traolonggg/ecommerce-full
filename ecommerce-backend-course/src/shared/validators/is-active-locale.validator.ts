import {
    ValidationOptions,
    ValidatorConstraint,
    ValidatorConstraintInterface,
    registerDecorator,
} from 'class-validator';
import { getActiveLocaleCodes } from '../utils/locale.util';

@ValidatorConstraint({ name: 'isActiveLocale', async: false })
export class IsActiveLocaleConstraint implements ValidatorConstraintInterface {
    validate(value: unknown): boolean {
        if (value === undefined || value === null || value === '') {
            return true;
        }
        if (typeof value !== 'string') {
            return false;
        }
        const normalized = value.trim().toLowerCase().split('-')[0];
        return getActiveLocaleCodes().includes(normalized);
    }

    defaultMessage(): string {
        return `locale must be one of: ${getActiveLocaleCodes().join(', ')}`;
    }
}

export function IsActiveLocale(validationOptions?: ValidationOptions) {
    return (object: object, propertyName: string) => {
        registerDecorator({
            target: object.constructor,
            propertyName,
            options: validationOptions,
            validator: IsActiveLocaleConstraint,
        });
    };
}
