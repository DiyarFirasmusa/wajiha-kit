import { http } from 'msw';
import { endpoints } from '@/shared/constants/api';
import {
  type AttributeDefinitionRequest,
  type AttributeDefinitionResponse,
  type AttributeOptionRequest,
  type AttributeOptionResponse,
  type OptionOrderRequest,
} from '@/shared/types/api/catalog';
import {
  AttributeDataTypeValues,
  type AttributeDataType,
} from '@/shared/types/api/enums';
import { isOneOf } from '@/shared/utils/is-one-of';
/** Attribute definitions and options. */
import {
  api,
  boolParam,
  fail,
  intParam,
  matches,
  nextCode,
  noContent,
  notFound,
  ok,
  paginate,
  param,
  readJson,
  sameCode,
  sortBy,
  textParam,
  validationProblem,
} from '../core';
import { newId } from '../seed/base';
import { attributeDefinitions, categoryAssignments } from '../seed/categories';
import { sortedOptions, toAttribute } from './categories';

const SORTABLE = {
  name: (row: AttributeDefinitionResponse) => row.name,
  code: (row: AttributeDefinitionResponse) => row.code,
  dataType: (row: AttributeDefinitionResponse) => row.dataType,
};

/** A malformed body (readJson returns {}) must fail validation, not throw. */
function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** 422 with field errors: the name is required and unique. */
function validateAttribute(
  request: Request,
  body: AttributeDefinitionRequest,
  current: AttributeDefinitionResponse | null,
): Promise<Response> | null {
  const errors: { field: string; ar: string; en: string }[] = [];
  const name = text(body.name);
  if (!name) {
    errors.push({ field: 'name', ar: 'الاسم مطلوب', en: 'Name is required' });
  } else if (
    attributeDefinitions.some(
      (d) => d.id !== current?.id && sameCode(d.name, name),
    )
  ) {
    errors.push({
      field: 'name',
      ar: 'اسم الخاصية مستخدم مسبقاً',
      en: 'Attribute name already exists',
    });
  }
  const code = body.code?.trim() || null;
  if (
    code !== null &&
    attributeDefinitions.some(
      (d) => d.id !== current?.id && sameCode(d.code, code),
    )
  ) {
    errors.push({
      field: 'code',
      ar: 'رمز الخاصية مستخدم مسبقاً',
      en: 'Attribute code already exists',
    });
  }
  return errors.length > 0 ? validationProblem(request, errors) : null;
}

export const attributeHandlers = [
  // ----- Attribute definitions and options -----
  http.get(api(endpoints.attributeDefinitions.list), async ({ request }) => {
    const url = new URL(request.url);
    const q = textParam(url, 'q');
    const dataType = textParam(url, 'dataType');
    const isActive = boolParam(url, 'isActive');
    const filtered = attributeDefinitions.filter(
      (d) =>
        matches(q, d.code, d.name) &&
        (dataType === '' || d.dataType === dataType) &&
        (isActive === undefined || d.isActive === isActive),
    );
    return ok(
      paginate(
        sortBy(filtered, url, SORTABLE).map((d) => toAttribute(d)),
        intParam(url, 'page', 1),
        intParam(url, 'pageSize', 10),
      ),
    );
  }),

  http.post(api(endpoints.attributeDefinitions.create), async ({ request }) => {
    const body = await readJson<AttributeDefinitionRequest>(request);
    const invalid = validateAttribute(request, body, null);
    if (invalid) {
      return invalid;
    }
    const code =
      body.code?.trim() ||
      nextCode(
        'ATTR',
        attributeDefinitions.map((d) => d.code),
      );
    const dataType: AttributeDataType = isOneOf(
      AttributeDataTypeValues,
      body.dataType,
    )
      ? body.dataType
      : 'TEXT';
    const definition: AttributeDefinitionResponse = {
      id: newId(),
      code,
      name: text(body.name),
      dataType,
      unitLabel: body.unitLabel?.trim() || null,
      isActive: body.isActive ?? true,
      options: [],
    };
    attributeDefinitions.push(definition);
    return ok(toAttribute(definition), 201);
  }),

  http.get(
    api(endpoints.attributeDefinitions.detail(':id')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      return definition ? ok(toAttribute(definition)) : notFound(request);
    },
  ),

  http.put(
    api(endpoints.attributeDefinitions.update(':id')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      if (!definition) {
        return notFound(request);
      }
      const body = await readJson<AttributeDefinitionRequest>(request);
      const invalid = validateAttribute(request, body, definition);
      if (invalid) {
        return invalid;
      }
      const code = body.code?.trim() || definition.code;
      Object.assign(definition, {
        code,
        name: text(body.name),
        dataType: body.dataType ?? definition.dataType,
        unitLabel: body.unitLabel?.trim() || null,
        isActive: body.isActive ?? definition.isActive,
      } satisfies Partial<AttributeDefinitionResponse>);
      return ok(toAttribute(definition));
    },
  ),

  http.delete(
    api(endpoints.attributeDefinitions.remove(':id')),
    async ({ params, request }) => {
      const id = param(params, 'id');
      const index = attributeDefinitions.findIndex((d) => d.id === id);
      if (index === -1) {
        return notFound(request);
      }
      if (categoryAssignments.some((a) => a.attributeDefinitionId === id)) {
        return fail(
          request,
          409,
          'الخاصية مرتبطة بفئات ولا يمكن حذفها، يمكنك إيقافها بدلاً من ذلك',
          'Attribute is assigned to categories and cannot be deleted; deactivate it instead',
        );
      }
      attributeDefinitions.splice(index, 1);
      return noContent();
    },
  ),

  http.get(
    api(endpoints.attributeDefinitions.options(':id')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      return definition ? ok(sortedOptions(definition)) : notFound(request);
    },
  ),

  http.post(
    api(endpoints.attributeDefinitions.options(':id')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      if (!definition) {
        return notFound(request);
      }
      const body = await readJson<AttributeOptionRequest>(request);
      const options = definition.options ?? [];
      if (options.some((o) => sameCode(o.label, body.label))) {
        return fail(
          request,
          409,
          'هذا الخيار موجود مسبقاً',
          'Option already exists',
        );
      }
      const option: AttributeOptionResponse = {
        id: newId(),
        code: body.code?.trim() || null,
        label: body.label,
        sortOrder: body.sortOrder ?? options.length + 1,
        isActive: body.isActive ?? true,
      };
      definition.options = [...options, option];
      return ok(option, 201);
    },
  ),

  // Must come before the `:optionId` handler, which would also match `/order`.
  http.put(
    api(endpoints.attributeDefinitions.optionsOrder(':id')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      if (!definition) {
        return notFound(request);
      }
      const body = await readJson<OptionOrderRequest>(request);
      const order = body.optionIds ?? [];
      for (const option of definition.options ?? []) {
        const position = order.indexOf(option.id);
        option.sortOrder =
          position === -1
            ? order.length + (option.sortOrder ?? 0)
            : position + 1;
      }
      return ok(sortedOptions(definition));
    },
  ),

  http.put(
    api(endpoints.attributeDefinitions.option(':id', ':optionId')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      const option = definition?.options?.find(
        (o) => o.id === param(params, 'optionId'),
      );
      if (!definition || !option) {
        return notFound(request);
      }
      const body = await readJson<AttributeOptionRequest>(request);
      if (
        (definition.options ?? []).some(
          (o) => o.id !== option.id && sameCode(o.label, body.label),
        )
      ) {
        return fail(
          request,
          409,
          'هذا الخيار موجود مسبقاً',
          'Option already exists',
        );
      }
      option.label = body.label ?? option.label;
      option.code = body.code?.trim() || option.code;
      option.sortOrder = body.sortOrder ?? option.sortOrder;
      option.isActive = body.isActive ?? option.isActive;
      return ok(option);
    },
  ),

  http.delete(
    api(endpoints.attributeDefinitions.option(':id', ':optionId')),
    async ({ params, request }) => {
      const definition = attributeDefinitions.find(
        (d) => d.id === param(params, 'id'),
      );
      const optionId = param(params, 'optionId');
      if (
        !definition ||
        !(definition.options ?? []).some((o) => o.id === optionId)
      ) {
        return notFound(request);
      }
      definition.options = (definition.options ?? []).filter(
        (o) => o.id !== optionId,
      );
      return noContent();
    },
  ),
];
